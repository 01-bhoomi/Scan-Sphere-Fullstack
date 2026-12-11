const Qr = require("../models/Qr");
const { recordScan } = require("../utils/recordScan");

const clientUrl = () => (process.env.CLIENT_URL || "").replace(/\/$/, "");

// GET /r/:code  -> this is the link inside every dynamic QR code
exports.redirectToDestination = async (req, res) => {
  try {
    res.set("Cache-Control", "no-store"); // so every scan reaches the server and gets counted

    const code = String(req.params.code || "");
    const qr = /^[A-Za-z0-9]{4,20}$/.test(code) ? await Qr.findOne({ shortCode: code }) : null;

    if (!qr || !qr.isDynamic) {
      return res.redirect(302, `${clientUrl()}/link/not-found`);
    }
    if (qr.expiresAt && qr.expiresAt <= new Date()) {
      return res.redirect(302, `${clientUrl()}/link/expired`);
    }
    if (qr.hasPassword) {
      return res.redirect(302, `${clientUrl()}/link/unlock/${qr.shortCode}`);
    }

    recordScan(qr, req.get("user-agent"));
    res.redirect(302, qr.content);
  } catch (err) {
    console.error(err);
    res.status(500).send("Something went wrong");
  }
};