const express = require("express");
const rateLimit = require("express-rate-limit");
const { unlockLink } = require("../controllers/publicController");

const router = express.Router();

// stops people from guessing a link's password again and again
const unlockLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts, please try again later" },
});

router.post("/unlock/:code", unlockLimiter, unlockLink);

module.exports = router;