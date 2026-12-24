const express = require("express");
const cors = require("cors");
const path = require("node:path");
const crypto = require("node:crypto");
const net = require("node:net");
const session = require("express-session");
const { MongoStore } = require("connect-mongo");
const { createClient } = require("redis");
if (process.env.NODE_ENV !== "test") {
    require("dotenv").config({ path: path.join(__dirname, ".env") });
}
const connectDB = require("./config/db");
const validateProductionMongoUri = require("./config/validateProductionMongoUri");
const taskRoutes = require("./routes/taskRoutes");
const authRoutes = require("./routes/authRoutes");
const errorHandler = require("./middleware/errorHandler");
const csrfProtection = require("./middleware/csrfProtection");

const production = process.env.NODE_ENV === "production";
const parseTrustedProxyCidrs = (value) => {
    const ranges = (value || "").split(",").map((range) => range.trim()).filter(Boolean);
    if (ranges.length === 0) throw new Error("TRUSTED_PROXY_CIDRS must identify trusted production proxies.");
    for (const range of ranges) {
        const [address, prefixText, ...extra] = range.split("/");
        const addressType = net.isIP(address);
        const prefix = prefixText === undefined ? (addressType === 4 ? 32 : 128) : Number(prefixText);
        const maximum = addressType === 4 ? 32 : 128;
        if (!addressType || extra.length > 0 || !Number.isInteger(prefix) || prefix < 1 || prefix > maximum) {
            throw new Error("TRUSTED_PROXY_CIDRS contains an invalid or overly broad proxy range.");
        }
    }
    return ranges;
};
const trustedProxyCidrs = production ? parseTrustedProxyCidrs(process.env.TRUSTED_PROXY_CIDRS) : [];
const allowedOrigins = (process.env.CLIENT_ORIGINS ||
    (production ? "" : "http://localhost:5173,http://127.0.0.1:5173"))
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

if (production && allowedOrigins.some((origin) => {
    try {
        const parsed = new URL(origin);
        return parsed.origin !== origin || parsed.protocol !== "https:";
    } catch {
        return true;
    }
})) {
    throw new Error("Production CLIENT_ORIGINS must contain exact HTTPS origins.");
}

const configuredSecret = process.env.SESSION_SECRET;
if (production && (!configuredSecret || Buffer.byteLength(configuredSecret, "utf8") < 32)) {
    throw new Error("SESSION_SECRET must contain at least 32 bytes in production.");
}
if (production && allowedOrigins.length === 0) {
    throw new Error("CLIENT_ORIGINS must contain at least one trusted origin in production.");
}
if (production) {
    validateProductionMongoUri(process.env.MONGODB_URI);
    let redisUrl;
    try {
        redisUrl = new URL(process.env.REDIS_URL || "");
    } catch {
        throw new Error("REDIS_URL must be a valid TLS Redis URL in production.");
    }
    if (redisUrl.protocol !== "rediss:" || !redisUrl.hostname) {
        throw new Error("REDIS_URL must use rediss:// with certificate validation in production.");
    }
    const rateLimitKeySecret = process.env.RATE_LIMIT_KEY_SECRET || "";
    if (Buffer.byteLength(rateLimitKeySecret, "utf8") < 32 || rateLimitKeySecret === configuredSecret) {
        throw new Error("RATE_LIMIT_KEY_SECRET must be an independent secret of at least 32 bytes in production.");
    }
}

const createApp = ({ sessionStore = new session.MemoryStore(), authLimiters } = {}) => {
    if (production && !authLimiters) {
        throw new Error("Shared Redis authentication rate limiters are required in production.");
    }
    const app = express();
    const sameSite = process.env.SESSION_COOKIE_SAME_SITE || "lax";
    if (!["lax", "strict", "none"].includes(sameSite)) {
        throw new Error("SESSION_COOKIE_SAME_SITE must be lax, strict, or none.");
    }
    if (sameSite === "none" && !production) {
        throw new Error("SameSite=None cookies require production HTTPS.");
    }

    app.disable("x-powered-by");
    if (production) app.set("trust proxy", trustedProxyCidrs);
    app.use(cors({
        origin(origin, callback) {
            callback(null, !origin || allowedOrigins.includes(origin));
        },
        credentials: true
    }));
    app.use((req, res, next) => {
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("X-Frame-Options", "DENY");
        res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
        if (production) res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
        next();
    });
    app.use(express.json({ limit: "32kb" }));
    app.use(session({
        name: "taskflow.sid",
        secret: configuredSecret || crypto.randomBytes(32).toString("hex"),
        store: sessionStore,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            secure: production,
            sameSite,
            maxAge: 1000 * 60 * 60 * 24 * 7,
            path: "/"
        }
    }));
    app.use("/api", (req, res, next) => {
        if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
        return csrfProtection(allowedOrigins)(req, res, next);
    });
    app.use("/api/auth", authRoutes.createAuthRouter(authLimiters || authRoutes.defaultLimiters));
    app.use("/api/tasks", taskRoutes);

    app.get("/", (req, res) => {
        res.status(200).json({
            success: true,
            message: "TaskFlow API is running!"
        });
    });

    app.use((req, res, next) => {
        const error = new Error("Route not found.");
        error.statusCode = 404;
        next(error);
    });

    app.use(errorHandler);
    return app;
};

const app = production ? null : createApp();

const sanitizeStartupError = (message) => String(message || "Unknown error")
    .replace(/(mongodb(?:\+srv)?|rediss?):\/\/\S+/gi, "[REDACTED_URI]");

const startServer = async () => {
    const port = process.env.PORT || 5000;
    let redisClient;
    let stage = "Redis connection";

    try {
        let authLimiters = authRoutes.defaultLimiters;
        if (production) {
            redisClient = createClient({ url: process.env.REDIS_URL });
            redisClient.on("error", () => {
                console.error("Authentication rate-limit Redis connection error.");
            });
            await redisClient.connect();
            stage = "Authentication rate limiter initialization";
            authLimiters = authRoutes.createAuthLimiters({
                redisClient,
                keySecret: process.env.RATE_LIMIT_KEY_SECRET
            });
        }
        stage = "MongoDB connection";
        await connectDB();
        stage = "MongoDB session store initialization";
        const persistentSessionStore = MongoStore.create({
            mongoUrl: process.env.MONGODB_URI,
            collectionName: "sessions",
            ttl: 60 * 60 * 24 * 7
        });
        stage = "Express app creation";
        const serverApp = createApp({ sessionStore: persistentSessionStore, authLimiters });
        stage = "HTTP server startup";
        serverApp.listen(port, () => {
            console.log(`Server running on port ${port}`);
        });
    } catch (error) {
        if (redisClient?.isOpen) await redisClient.quit().catch(() => {});
        const codePart = error?.code ? ` [code=${error.code}]` : "";
        console.error(
            `Unable to start TaskFlow API during [${stage}]: ${error?.name || "Error"}${codePart}: ${sanitizeStartupError(error?.message)}`
        );
        process.exitCode = 1;
    }
};

if (require.main === module) {
    startServer();
}

module.exports = { app, createApp, startServer };