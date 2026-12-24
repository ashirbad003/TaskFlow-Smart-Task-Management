const crypto = require("node:crypto");
const { rateLimit, MemoryStore } = require("express-rate-limit");
const { RedisStore } = require("rate-limit-redis");

const genericStoreError = () => {
    const error = new Error("Authentication protection is temporarily unavailable.");
    error.statusCode = 503;
    return error;
};

const createAuthRateLimiters = ({
    redisClient,
    keySecret,
    memoryStore = false,
    keyPrefix = "taskflow:auth",
    windowOverrides = {}
} = {}) => {
    if (!memoryStore && (!redisClient || Buffer.byteLength(keySecret || "", "utf8") < 32)) {
        throw new Error("A connected Redis client and 32-byte rate-limit key secret are required.");
    }

    const stores = [];
    const wrapStoreErrors = (limiter) => (req, res, next) => {
        limiter(req, res, (error) => {
            if (error && error.statusCode !== 429) return next(genericStoreError());
            next(error);
        });
    };
    const createStore = (prefix) => {
        const store = memoryStore
            ? new MemoryStore()
            : new RedisStore({
                prefix,
                sendCommand: async (...args) => {
                    try {
                        return await redisClient.sendCommand(args);
                    } catch {
                        throw new Error("Rate-limit Redis command failed.");
                    }
                }
            });
        stores.push(store);
        return store;
    };
    const createLimiter = ({ prefix, windowMs, limit, keyGenerator }) => wrapStoreErrors(rateLimit({
        windowMs,
        limit,
        store: createStore(prefix),
        standardHeaders: "draft-8",
        legacyHeaders: false,
        ...(keyGenerator ? {
            keyGenerator,
            validate: { keyGeneratorIpFallback: false }
        } : {}),
        handler(req, res, next) {
            const error = new Error("Too many authentication attempts. Try again later.");
            error.statusCode = 429;
            const resetTime = req.rateLimit?.resetTime;
            if (resetTime instanceof Date) {
                res.setHeader("Retry-After", String(Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 1000))));
            }
            next(error);
        }
    }));
    const accountKey = (scope) => (req) => {
        const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
        return crypto.createHmac("sha256", keySecret).update(`${scope}:${email}`).digest("hex");
    };

    const sharedIp = createLimiter({
        prefix: `${keyPrefix}:ip:`,
        windowMs: windowOverrides.ip || windowOverrides.loginIp || 15 * 60 * 1000,
        limit: 10
    });
    const loginAccount = createLimiter({
        prefix: `${keyPrefix}:login:account:`,
        windowMs: windowOverrides.loginAccount || 15 * 60 * 1000,
        limit: 10,
        keyGenerator: accountKey("login")
    });
    const registerAccount = createLimiter({
        prefix: `${keyPrefix}:register:account:`,
        windowMs: windowOverrides.registerAccount || 60 * 60 * 1000,
        limit: 3,
        keyGenerator: accountKey("register")
    });

    return {
        loginIp: sharedIp,
        loginAccount,
        registerIp: sharedIp,
        registerAccount,
        reset() {
            for (const store of stores) store.resetAll?.();
        }
    };
};

const authRateLimit = createAuthRateLimiters({ memoryStore: true, keySecret: "test-only-rate-limit-secret" });

module.exports = authRateLimit;
module.exports.createAuthRateLimiters = createAuthRateLimiters;
