const express = require("express");
const {
  createQr,
  listQrs,
  getQr,
  updateQr,
  deleteQr,
  getAnalytics,
} = require("../controllers/qrController");
const { protect } = require("../middleware/auth");

const router = express.Router();

// every QR route needs a logged-in user
router.use(protect);

router.route("/").get(listQrs).post(createQr);
router.get("/:id/analytics", getAnalytics);
router.route("/:id").get(getQr).patch(updateQr).delete(deleteQr);

module.exports = router;