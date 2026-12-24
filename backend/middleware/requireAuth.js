const requireAuth = (req, res, next) => {
    if (!req.session?.userId) {
        const error = new Error("Authentication is required.");
        error.statusCode = 401;
        return next(error);
    }
    next();
};

module.exports = requireAuth;
