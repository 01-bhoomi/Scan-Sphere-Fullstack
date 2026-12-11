const Qr = require("../models/Qr");
const Scan = require("../models/Scan");
const { parseUserAgent } = require("./userAgent");

// counts one scan; never blocks or breaks the redirect if it fails
const recordScan = (qr, userAgent) => {
  const info = parseUserAgent(userAgent);
  if (info.device === "bot") return; // link-preview bots are not real scans

  Qr.updateOne({ _id: qr._id }, { $inc: { scanCount: 1 } }).catch((err) =>
    console.error("scanCount update failed:", err.message)
  );
  Scan.create({ qr: qr._id, device: info.device, os: info.os, browser: info.browser }).catch((err) =>
    console.error("scan save failed:", err.message)
  );
};

module.exports = { recordScan };
