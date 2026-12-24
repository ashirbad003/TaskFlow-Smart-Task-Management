const crypto = require("node:crypto");

const csrfProtection = (allowedOrigins) => (req, res, next) => {
    const origin = req.get("origin");
    const suppliedToken = req.get("x-csrf-token");
    const sessionToken = req.session?.csrfToken;

    if (!origin || !allowedOrigins.includes(origin) ||
        typeof suppliedToken !== "string" || typeof sessionToken !== "string") {
        const error = new Error("A valid origin and CSRF token are required.");
        error.statusCode = 403;
        return next(error);
    }

    const supplied = Buffer.from(suppliedToken);
    const expected = Buffer.from(sessionToken);
    if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) {
        const error = new Error("A valid origin and CSRF token are required.");
        error.statusCode = 403;
        return next(error);
    }

    next();
};

module.exports = csrfProtection;
