const express = require("express");
const rateLimit = require("express-rate-limit");
const router = express.Router();
const c = require("../controllers/passwordResetController");

const limiter = (max) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many attempts. Please try again later." },
  });

router.post("/forgot-password", limiter(8), c.forgotPassword);
router.post("/reset-password/:token", limiter(15), c.resetPassword);

module.exports = router;