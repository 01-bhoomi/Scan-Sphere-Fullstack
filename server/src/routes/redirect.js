const express = require("express");
const { redirectToDestination } = require("../controllers/redirectController");

const router = express.Router();

router.get("/:code", redirectToDestination);

module.exports = router;