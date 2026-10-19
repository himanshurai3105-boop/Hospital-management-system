const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Inquiry = require("../models/Inquiry");
const User = require("../models/User");

const isStr = (v) => typeof v === "string";
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STATUSES = ["new", "in_progress", "resolved"];

// "+91 98765 43210", "09876543210" jaise formats ko 10 digit mein badalta hai
const normalizePhone = (raw) => {
  let d = String(raw || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d;
};

// Form public hai, par token ho to user ko pehchan lo (galat/expired token par chupchaap anonymous)
const optionalUser = async (req) => {
  try {
    const h = req.headers.authorization;
    if (!h || !h.startsWith("Bearer")) return null;
    const decoded = jwt.verify(h.split(" ")[1], process.env.JWT_SECRET);
    const u = await User.findById(decoded.id).select("_id isActive");
    return u && u.isActive !== false ? u : null;
  } catch (e) {
    return null;
  }
};

const newReference = () =>
  `Q${Date.now().toString(36).toUpperCase().slice(-6)}${crypto.randomInt(10, 100)}`;

// POST /api/inquiries   (public)
exports.createInquiry = async (req, res) => {
  try {
    const b = req.body || {};

    // Honeypot: bot ye chhupa hua field bhar deta hai. Chupchaap success dikhao, save mat karo
    if (b.website) return res.status(201).json({ ok: true, reference: "-" });

    const name = isStr(b.name) ? b.name.trim() : "";
    const email = isStr(b.email) ? b.email.trim().toLowerCase() : "";
    const phone = normalizePhone(b.phone);
    const subject = isStr(b.subject) ? b.subject.trim() : "";
    const message = isStr(b.message) ? b.message.trim() : "";

    if (name.length < 2 || name.length > 100) return res.status(400).json({ message: "Please enter your full name" });
    if (!EMAIL_RE.test(email) || email.length > 120) return res.status(400).json({ message: "Please enter a valid email" });
    if (!/^[6-9]\d{9}$/.test(phone)) return res.status(400).json({ message: "Please enter a valid 10-digit phone number" });
    if (subject.length < 3 || subject.length > 150) return res.status(400).json({ message: "Subject must be 3 to 150 characters" });
    if (message.length < 10 || message.length > 2000) return res.status(400).json({ message: "Message must be 10 to 2000 characters" });

    // Wahi message dobara (double click / refresh)
    const dup = await Inquiry.exists({
      email,
      message,
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });
    if (dup) return res.status(409).json({ message: "We already received this message. We will get back to you soon." });
        // Ek hi insaan (email ya phone) ghante mein 5 se zyada nahi
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recent = await Inquiry.countDocuments({ $or: [{ email }, { phone }], createdAt: { $gte: hourAgo } });
    if (recent >= 5) {
      return res.status(429).json({
        message: "You have sent several messages recently. Please wait a while before sending another.",
      });
    }

    const user = await optionalUser(req);
    let doc = null;
    for (let i = 0; i < 3 && !doc; i++) {
      try {
        doc = await Inquiry.create({
          reference: newReference(),
          name, email, phone, subject, message,
          source: b.source === "faq" ? "faq" : "contact",
          user: user?._id,
        });
      } catch (e) {
        if (e.code !== 11000) throw e; // reference ka collision ho to dobara try
      }
    }
    if (!doc) return res.status(500).json({ message: "Could not send your message. Please try again." });

    res.status(201).json({ ok: true, reference: doc.reference });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not send your message. Please try again." });
  }
};

// GET /api/inquiries/my   (logged-in user ke apne sawal)
exports.getMyInquiries = async (req, res) => {
  try {
    const items = await Inquiry.find({ user: req.user._id })
      .select("reference subject message status reply repliedAt createdAt")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json(items);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load your queries" });
  }
};

// GET /api/inquiries?status=&q=&page=   (admin)
exports.listInquiries = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = 20;
    const filter = {};
    if (STATUSES.includes(req.query.status)) filter.status = req.query.status;

    const q = isStr(req.query.q) ? req.query.q.trim() : "";
    if (q) {
      const rx = new RegExp(esc(q), "i");
      filter.$or = [{ name: rx }, { email: rx }, { phone: rx }, { subject: rx }, { reference: rx }];
    }

    const [items, total, grouped] = await Promise.all([
      Inquiry.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("repliedBy", "name")
        .lean(),
      Inquiry.countDocuments(filter),
      Inquiry.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    ]);

    const counts = { new: 0, in_progress: 0, resolved: 0 };
    for (const g of grouped) counts[g._id] = g.n;
    counts.all = counts.new + counts.in_progress + counts.resolved;

    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)), counts });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load queries" });
  }
};

// PUT /api/inquiries/:id   { status, reply }   (admin)
exports.updateInquiry = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid query" });
    const item = await Inquiry.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Query not found" });

    const { status, reply } = req.body || {};

    if (status !== undefined) {
      if (!STATUSES.includes(status)) return res.status(400).json({ message: "Invalid status" });
      item.status = status;
    }
    let replyChanged = false;
    if (reply !== undefined) {
      if (!isStr(reply) || reply.length > 2000) return res.status(400).json({ message: "Reply is too long (max 2000 characters)" });
      const r = reply.trim();
      if (r !== (item.reply || "")) {
        item.reply = r || undefined;
        item.repliedAt = r ? new Date() : undefined;
        item.repliedBy = r ? req.user._id : undefined;
        if (r) replyChanged = true;
      }
    }

    await item.save();
        if (replyChanged) {
      require("../utils/mailer").sendMailSafe({
        to: item.email,
        subject: `Re: ${item.subject} (${item.reference})`,
        html: require("../utils/mailer").layout(
          "We replied to your query",
          `<p>Hello ${require("../utils/mailer").escHtml(item.name)},</p><p>${require("../utils/mailer").escHtml(item.reply).replace(/\n/g, "<br>")}</p>`
        ),
      });
    }
    res.json(item);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not update the query" });
  }
};
// GET /api/inquiries/stats   (admin, navbar ke badge ke liye)
exports.getStats = async (req, res) => {
  try {
    const n = await Inquiry.countDocuments({ status: "new" });
    res.json({ new: n });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load stats" });
  }
};