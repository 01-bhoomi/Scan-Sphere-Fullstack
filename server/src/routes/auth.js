const express = require("express");
const rateLimit = require("express-rate-limit");
const { signup, login, refresh, me } = require("../controllers/authController");
const { protect } = require("../middleware/auth");

const router = express.Router();

// stricter limit for signup/login to slow down password guessing
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts, please try again later" },
});

router.post("/signup", authLimiter, signup);
router.post("/login", authLimiter, login);
router.post("/refresh", refresh);
router.get("/me", protect, me);

module.exports = router;