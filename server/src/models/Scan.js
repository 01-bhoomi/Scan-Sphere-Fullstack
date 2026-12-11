const mongoose = require("mongoose");

// one document = one scan of a dynamic QR code
const scanSchema = new mongoose.Schema(
  {
    qr: { type: mongoose.Schema.Types.ObjectId, ref: "Qr", required: true, index: true },
    device: { type: String, default: "other" }, // mobile, tablet, desktop, other
    os: { type: String, default: "Other" },
    browser: { type: String, default: "Other" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

module.exports = mongoose.model("Scan", scanSchema);