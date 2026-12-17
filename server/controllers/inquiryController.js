const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Inquiry = require("../models/Inquiry");
const User = require("../models/User");

const isStr = (v) => typeof v === "string";
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STATUSES = ["new", "in_progress", "resolved"];
const TOPICS = ["appointment", "checkup", "bill", "report", "other"];
const TOPIC_TEXT = { appointment: "Appointment", checkup: "Health check-up or lab test", bill: "Bill or payment", report: "Reports", other: "Other" };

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
          topic: TOPICS.includes(b.topic) ? b.topic : "other",
          user: user?._id,
        });
      } catch (e) {
        if (e.code !== 11000) throw e; // reference ka collision ho to dobara try
      }
    }
    if (!doc) return res.status(500).json({ message: "Could not send your message. Please try again." });

    // Bhejne wale ko pushti (mailer set ho tab), taaki reference number unke paas rahe
    const M = require("../utils/mailer");
    if (M.mailConfigured()) M.sendMailSafe({
      to: doc.email,
      subject: `We received your message (${doc.reference})`,
      html: M.layout(
        "We received your message",
        `<p>Hello ${M.escHtml(doc.name)},</p><p>Thank you for writing to us about <strong>${M.escHtml(doc.subject)}</strong>. Our front desk team will reply by email${require("../utils/notify").waConfigured() ? " and WhatsApp" : ""}, usually within one working day.</p><p>Your reference number is <strong>${doc.reference}</strong>.</p><p>For a medical emergency, please call 112 or come to the emergency desk.</p>`
      ),
    });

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
    if (TOPICS.includes(req.query.topic)) filter.topic = req.query.topic;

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

    if (replyChanged && item.status === "new") item.status = "in_progress";
    await item.save();
    if (replyChanged) {
      // Jawab: email + WhatsApp (jo set ho). Kis raaste se gaya, wo save karte hain.
      const M = require("../utils/mailer");
      const N = require("../utils/notify");
      const [mailed, waSent] = await Promise.all([
        M.mailConfigured()
          ? M.sendMail({
              to: item.email,
              subject: `Re: ${item.subject} (${item.reference})`,
              html: M.layout(
                "We replied to your query",
                `<p>Hello ${M.escHtml(item.name)},</p><p>${M.escHtml(item.reply).replace(/\n/g, "<br>")}</p><p style="color:#667">Reference: ${item.reference}</p>`
              ),
            }).then(() => true, (e) => (console.error("Query reply mail failed:", e.message), false))
          : false,
        // Meta template: hms_query_reply  {{1}} naam, {{2}} reference, {{3}} jawab (shuru ke 200 akshar)
        N.sendWhatsApp(item.phone, "hms_query_reply", [item.name, item.reference, item.reply]),
      ]);
      item.replySent = { email: !!mailed, whatsapp: !!waSent };
      await item.save();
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