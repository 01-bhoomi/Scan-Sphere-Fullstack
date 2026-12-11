const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Qr = require("../models/Qr");
const Scan = require("../models/Scan");
const { generateShortCode } = require("../utils/shortCode");

const TYPES = ["url", "text", "wifi", "email", "phone", "contact", "upi"];
const EC_LEVELS = ["L", "M", "Q", "H"];
const DOT_STYLES = ["square", "rounded", "dots", "classy", "extra-rounded"];
const CORNER_STYLES = ["square", "extra-rounded", "dot"];
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

const baseUrl = () => (process.env.BASE_URL || "").replace(/\/$/, "");

// the shape we send to the frontend
const serialize = (qr) => ({
  id: qr._id,
  title: qr.title,
  type: qr.type,
  content: qr.content,
  isDynamic: qr.isDynamic,
  shortCode: qr.shortCode,
  // what the QR image should actually contain
  qrValue: qr.isDynamic ? `${baseUrl()}/r/${qr.shortCode}` : qr.content,
  design: {
    fgColor: qr.design.fgColor,
    bgColor: qr.design.bgColor,
    size: qr.design.size,
    errorCorrection: qr.design.errorCorrection,
    dotStyle: qr.design.dotStyle,
    cornerStyle: qr.design.cornerStyle,
  },
  favourite: qr.favourite,
  expiresAt: qr.expiresAt,
  hasPassword: qr.hasPassword,
  scanCount: qr.scanCount,
  createdAt: qr.createdAt,
  updatedAt: qr.updatedAt,
});

const isHttpUrl = (value) => {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch (err) {
    return false;
  }
};

// checks the design object and returns only the valid fields
const readDesign = (input) => {
  const design = {};
  if (input === undefined) return { design };
  if (typeof input !== "object" || input === null) return { error: "Design must be an object" };

  if (input.fgColor !== undefined) {
    if (!HEX_COLOR.test(input.fgColor)) return { error: "fgColor must be a hex color like #000000" };
    design.fgColor = input.fgColor;
  }
  if (input.bgColor !== undefined) {
    if (!HEX_COLOR.test(input.bgColor)) return { error: "bgColor must be a hex color like #ffffff" };
    design.bgColor = input.bgColor;
  }
  if (input.size !== undefined) {
    const size = Number(input.size);
    if (!Number.isInteger(size) || size < 100 || size > 1000) {
      return { error: "size must be a whole number between 100 and 1000" };
    }
    design.size = size;
  }
  if (input.errorCorrection !== undefined) {
    if (!EC_LEVELS.includes(input.errorCorrection)) {
      return { error: "errorCorrection must be L, M, Q or H" };
    }
    design.errorCorrection = input.errorCorrection;
  }
  if (input.dotStyle !== undefined) {
    if (!DOT_STYLES.includes(input.dotStyle)) return { error: "Invalid dot style" };
    design.dotStyle = input.dotStyle;
  }
  if (input.cornerStyle !== undefined) {
    if (!CORNER_STYLES.includes(input.cornerStyle)) return { error: "Invalid corner style" };
    design.cornerStyle = input.cornerStyle;
  }
  return { design };
};

// null or "" clears the expiry
const readExpiry = (value) => {
  if (value === null || value === "") return { date: null };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { error: "expiresAt must be a valid date" };
  if (date <= new Date()) return { error: "expiresAt must be in the future" };
  return { date };
};

const findOwned = async (req) => {
  if (!mongoose.isValidObjectId(req.params.id)) return null;
  return Qr.findOne({ _id: req.params.id, owner: req.user._id });
};

// POST /api/qrs
exports.createQr = async (req, res) => {
  try {
    const title = String(req.body.title || "").trim();
    const type = String(req.body.type || "");
    const content = String(req.body.content || "").trim();
    const isDynamic = req.body.isDynamic === true;

    if (!title || !content) {
      return res.status(400).json({ message: "Title and content are required" });
    }
    if (title.length > 80) {
      return res.status(400).json({ message: "Title can be at most 80 characters" });
    }
    if (!TYPES.includes(type)) {
      return res.status(400).json({ message: `Type must be one of: ${TYPES.join(", ")}` });
    }
    if (content.length > 2000) {
      return res.status(400).json({ message: "Content can be at most 2000 characters" });
    }

    const { design, error: designError } = readDesign(req.body.design);
    if (designError) return res.status(400).json({ message: designError });

    const doc = { owner: req.user._id, title, type, content, isDynamic, design };

    if (isDynamic) {
      if (type !== "url") {
        return res.status(400).json({ message: "Only URL QR codes can be dynamic" });
      }
      if (!isHttpUrl(content)) {
        return res.status(400).json({ message: "Enter a valid http or https URL" });
      }

      if (req.body.expiresAt) {
        const { date, error } = readExpiry(req.body.expiresAt);
        if (error) return res.status(400).json({ message: error });
        doc.expiresAt = date;
      }

      if (req.body.password) {
        const password = String(req.body.password);
        if (password.length < 4) {
          return res.status(400).json({ message: "Link password must be at least 4 characters" });
        }
        doc.passwordHash = await bcrypt.hash(password, 10);
        doc.hasPassword = true;
      }

      // find a short code that is not used yet
      for (let i = 0; i < 5 && !doc.shortCode; i++) {
        const code = generateShortCode();
        if (!(await Qr.exists({ shortCode: code }))) doc.shortCode = code;
      }
      if (!doc.shortCode) {
        return res.status(500).json({ message: "Could not create the short link, try again" });
      }
    } else if (req.body.expiresAt || req.body.password) {
      return res
        .status(400)
        .json({ message: "Expiry and password work only with dynamic URL QR codes" });
    }

    const qr = await Qr.create(doc);
    res.status(201).json({ qr: serialize(qr) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/qrs?search=&favourite=true&type=url
exports.listQrs = async (req, res) => {
  try {
    const filter = { owner: req.user._id };

    if (req.query.favourite === "true") filter.favourite = true;
    if (TYPES.includes(req.query.type)) filter.type = req.query.type;

    const search = String(req.query.search || "").trim();
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.title = { $regex: escaped, $options: "i" };
    }

    const qrs = await Qr.find(filter).sort({ createdAt: -1 }).limit(200);
    res.json({ qrs: qrs.map(serialize) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/qrs/:id
exports.getQr = async (req, res) => {
  try {
    const qr = await findOwned(req);
    if (!qr) return res.status(404).json({ message: "QR code not found" });
    res.json({ qr: serialize(qr) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// PATCH /api/qrs/:id
exports.updateQr = async (req, res) => {
  try {
    const qr = await findOwned(req);
    if (!qr) return res.status(404).json({ message: "QR code not found" });

    const body = req.body;

    if (body.title !== undefined) {
      const title = String(body.title).trim();
      if (!title || title.length > 80) {
        return res.status(400).json({ message: "Title must be 1 to 80 characters" });
      }
      qr.title = title;
    }

    if (body.content !== undefined) {
      const content = String(body.content).trim();
      if (!content || content.length > 2000) {
        return res.status(400).json({ message: "Content must be 1 to 2000 characters" });
      }
      if (qr.isDynamic && !isHttpUrl(content)) {
        return res.status(400).json({ message: "Enter a valid http or https URL" });
      }
      qr.content = content;
    }

    if (body.favourite !== undefined) qr.favourite = body.favourite === true;

    if (body.design !== undefined) {
      const { design, error } = readDesign(body.design);
      if (error) return res.status(400).json({ message: error });
      Object.entries(design).forEach(([key, value]) => qr.set(`design.${key}`, value));
    }

    if ((body.expiresAt !== undefined || body.password !== undefined) && !qr.isDynamic) {
      return res
        .status(400)
        .json({ message: "Expiry and password work only with dynamic URL QR codes" });
    }

    if (body.expiresAt !== undefined) {
      const { date, error } = readExpiry(body.expiresAt);
      if (error) return res.status(400).json({ message: error });
      qr.expiresAt = date === null ? undefined : date;
    }

    if (body.password !== undefined) {
      if (body.password === null || body.password === "") {
        qr.passwordHash = undefined;
        qr.hasPassword = false;
      } else {
        const password = String(body.password);
        if (password.length < 4) {
          return res.status(400).json({ message: "Link password must be at least 4 characters" });
        }
        qr.passwordHash = await bcrypt.hash(password, 10);
        qr.hasPassword = true;
      }
    }

    await qr.save();
    res.json({ qr: serialize(qr) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// DELETE /api/qrs/:id
exports.deleteQr = async (req, res) => {
  try {
    const qr = await findOwned(req);
    if (!qr) return res.status(404).json({ message: "QR code not found" });
    await Scan.deleteMany({ qr: qr._id });
    await qr.deleteOne();
    res.json({ message: "QR code deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/qrs/:id/analytics
exports.getAnalytics = async (req, res) => {
  try {
    const qr = await findOwned(req);
    if (!qr) return res.status(404).json({ message: "QR code not found" });

    const DAYS = 30;
    const TIME_ZONE = "Asia/Kolkata";
    const since = new Date(Date.now() - DAYS * 24 * 60 * 60 * 1000);
    const countBy = (field) => [
      { $match: { qr: qr._id } },
      { $group: { _id: `$${field}`, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ];

    const [daily, devices, browsers, systems, recent] = await Promise.all([
      Scan.aggregate([
        { $match: { qr: qr._id, createdAt: { $gte: since } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: TIME_ZONE } },
            count: { $sum: 1 },
          },
        },
      ]),
      Scan.aggregate(countBy("device")),
      Scan.aggregate(countBy("browser")),
      Scan.aggregate(countBy("os")),
      Scan.find({ qr: qr._id }).sort({ createdAt: -1 }).limit(10),
    ]);

    // one entry for each of the last 30 days, including days with 0 scans
    const perDay = new Map(daily.map((d) => [d._id, d.count]));
    const last30Days = [];
    for (let i = DAYS - 1; i >= 0; i--) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toLocaleDateString("en-CA", {
        timeZone: TIME_ZONE,
      });
      last30Days.push({ date, count: perDay.get(date) || 0 });
    }

    const toList = (rows) => rows.map((r) => ({ name: r._id, count: r.count }));

    res.json({
      analytics: {
        totalScans: qr.scanCount,
        last30Days,
        devices: toList(devices),
        browsers: toList(browsers),
        os: toList(systems),
        recent: recent.map((s) => ({
          device: s.device,
          os: s.os,
          browser: s.browser,
          at: s.createdAt,
        })),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};