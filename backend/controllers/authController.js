const bcrypt = require("bcrypt");
const crypto = require("node:crypto");
const User = require("../models/User");

const bcryptRounds = 12;
const dummyPasswordHash = bcrypt.hash(crypto.randomBytes(32).toString("hex"), bcryptRounds);

const createHttpError = (statusCode, message) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const validateCredentials = (body) => {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw createHttpError(400, "Request body must be a JSON object.");
    }

    const fields = Object.keys(body);
    if (fields.some((field) => !["email", "password"].includes(field))) {
        throw createHttpError(400, "Only email and password may be provided.");
    }

    if (typeof body.email !== "string" || body.email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
        throw createHttpError(400, "A valid email address is required.");
    }

    if (typeof body.password !== "string" || body.password.length < 12 ||
        Buffer.byteLength(body.password, "utf8") > 72) {
        throw createHttpError(400, "Password must contain 12 to 72 UTF-8 bytes.");
    }

    return {
        email: body.email.trim().toLowerCase(),
        password: body.password
    };
};

const publicUser = (user) => ({
    id: user.id || String(user._id),
    email: user.email
});

const regenerateSession = (req) => new Promise((resolve, reject) => {
    req.session.regenerate((error) => error ? reject(error) : resolve());
});

const saveSession = (req) => new Promise((resolve, reject) => {
    req.session.save((error) => error ? reject(error) : resolve());
});

const destroySession = (req) => new Promise((resolve, reject) => {
    req.session.destroy((error) => error ? reject(error) : resolve());
});

const clearSessionCookie = (req, res) => {
    res.clearCookie("taskflow.sid", {
        httpOnly: true,
        secure: req.app.get("env") === "production",
        sameSite: process.env.SESSION_COOKIE_SAME_SITE || "lax",
        path: "/"
    });
};

const register = async (req, res) => {
    const { email, password } = validateCredentials(req.body);
    const passwordHash = await bcrypt.hash(password, bcryptRounds);

    let user;
    try {
        user = await User.create({ email, passwordHash });
    } catch (error) {
        if (error.code === 11000) {
            throw createHttpError(409, "An account with this email already exists.");
        }
        throw error;
    }

    await regenerateSession(req);
    req.session.userId = String(user._id);
    await saveSession(req);
    res.status(201).json({ success: true, data: { user: publicUser(user) } });
};

const login = async (req, res) => {
    const { email, password } = validateCredentials(req.body);
    const user = await User.findOne({ email }).select("+passwordHash");
    const storedHash = user ? user.passwordHash : await dummyPasswordHash;
    const validPassword = await bcrypt.compare(password, storedHash);
    if (!validPassword) {
        throw createHttpError(401, "Email or password is incorrect.");
    }

    await regenerateSession(req);
    req.session.userId = String(user._id);
    await saveSession(req);
    res.status(200).json({ success: true, data: { user: publicUser(user) } });
};

const logout = (req, res, next) => {
    req.session.destroy((error) => {
        if (error) return next(error);
        clearSessionCookie(req, res);
        res.status(200).json({ success: true, data: { message: "Logged out." } });
    });
};

const getCurrentUser = async (req, res) => {
    if (!req.session.userId) {
        throw createHttpError(401, "Authentication is required.");
    }
    const user = await User.findById(req.session.userId);
    if (!user) {
        await destroySession(req);
        clearSessionCookie(req, res);
        throw createHttpError(401, "Authentication is required.");
    }
    res.status(200).json({ success: true, data: { user: publicUser(user) } });
};

module.exports = { getCurrentUser, login, logout, register, validateCredentials };
