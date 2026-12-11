const bcrypt = require("bcryptjs");
const Qr = require("../models/Qr");
const { recordScan } = require("../utils/recordScan");

// POST /api/public/unlock/:code   body: { password }
exports.unlockLink = async (req, res) => {
  try {
    const code = String(req.params.code || "");
    const password = String((req.body && req.body.password) || "");

    const qr = await Qr.findOne({ shortCode: code }).select("+passwordHash");
    if (!qr || !qr.isDynamic) {
      return res.status(404).json({ message: "Link not found" });
    }
    if (qr.expiresAt && qr.expiresAt <= new Date()) {
      return res.status(410).json({ message: "This link has expired" });
    }
    if (!qr.hasPassword) {
      return res.json({ url: qr.content });
    }
    if (!password) {
      return res.status(400).json({ message: "Password is required" });
    }

    const correct = await bcrypt.compare(password, qr.passwordHash);
    if (!correct) {
      return res.status(401).json({ message: "Incorrect password" });
    }

    recordScan(qr, req.get("user-agent"));
    res.json({ url: qr.content });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};