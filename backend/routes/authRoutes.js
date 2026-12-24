const express = require("express");
const crypto = require("node:crypto");
const authController = require("../controllers/authController");
const requireAuth = require("../middleware/requireAuth");
const authRateLimit = require("../middleware/authRateLimit");

const createAuthRouter = (limiters = authRateLimit) => {
    const router = express.Router();

    router.get("/csrf", (req, res) => {
        if (!req.session.csrfToken) {
            req.session.csrfToken = crypto.randomBytes(32).toString("hex");
        }
        res.status(200).json({ success: true, data: { token: req.session.csrfToken } });
    });
    router.post("/register", limiters.registerIp, limiters.registerAccount, authController.register);
    router.post("/login", limiters.loginIp, limiters.loginAccount, authController.login);
    router.post("/logout", requireAuth, authController.logout);
    router.get("/me", requireAuth, authController.getCurrentUser);
    return router;
};

const router = createAuthRouter();
router.createAuthRouter = createAuthRouter;
router.createAuthLimiters = authRateLimit.createAuthRateLimiters;
router.defaultLimiters = authRateLimit;

module.exports = router;
