const mongoose = require("mongoose");

const qrSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    type: {
      type: String,
      required: true,
      enum: ["url", "text", "wifi", "email", "phone", "contact", "upi"],
    },
    // static QR: the text stored inside the QR. Dynamic QR: the destination URL.
    content: { type: String, required: true, maxlength: 2000 },

    // dynamic QR = QR holds a short link (/r/shortCode) that redirects to `content`
    isDynamic: { type: Boolean, default: false },
    shortCode: { type: String, unique: true, sparse: true },

    design: {
      fgColor: { type: String, default: "#000000" },
      bgColor: { type: String, default: "#ffffff" },
      size: { type: Number, default: 300, min: 100, max: 1000 },
      errorCorrection: { type: String, enum: ["L", "M", "Q", "H"], default: "M" },
      dotStyle: { type: String, enum: ["square", "rounded", "dots", "classy", "extra-rounded"], default: "square" },
      cornerStyle: { type: String, enum: ["square", "extra-rounded", "dot"], default: "square" },
    },

    favourite: { type: Boolean, default: false },

    // only for dynamic QR codes
    expiresAt: { type: Date },
    hasPassword: { type: Boolean, default: false },
    passwordHash: { type: String, select: false },

    scanCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Qr", qrSchema);