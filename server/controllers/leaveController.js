const mongoose = require("mongoose");
const Leave = require("../models/Leave");
const User = require("../models/User");
const S = require("../utils/slotTime");
const { MAX_DAYS, isDate, daysBetween, describe, monthDaysForYear } = require("../utils/leaveUtil");
const { countAffected, cancelBookingsForLeave } = require("../utils/leaveConflicts");
const { sendMailSafe, layout, escHtml } = require("../utils/mailer");

const TYPES = ["casual", "sick", "emergency", "other"];
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const fail = (status, message) => Object.assign(new Error(message), { status });
const sendError = (res, error, fallback) => {
  if (error.status) return res.status(error.status).json({ message: error.message });
  console.error(error);
  return res.status(500).json({ message: fallback });
};
const validId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw fail(400, "Invalid id");
};

const pad = (n) => String(n).padStart(2, "0");
const toInt = (v, lo, hi) => {
  const n = parseInt(v, 10);
  return Number.isInteger(n) && n >= lo && n <= hi ? n : null;
};
const thisYear = () => Number(S.getTodayStr().slice(0, 4));
const rangeOf = (year, month) =>
  month
    ? [`${year}-${pad(month)}-01`, `${year}-${pad(month)}-${pad(new Date(Date.UTC(year, month, 0)).getUTCDate())}`]
    : [`${year}-01-01`, `${year}-12-31`];

// year="all" ho to koi date filter nahi
const periodFilter = (q) => {
  if (q.year === "all") return {};
  const year = toInt(q.year, 2000, 2100) || thisYear();
  const [a, b] = rangeOf(year, toInt(q.month, 1, 12));
  return { from: { $lte: b }, to: { $gte: a } };
};

const whoFilter = (who) => {
  if (!who) return {};
  if (String(who).startsWith("staff:")) return { role: "staff", staffType: String(who).slice(6) };
  return ["doctor", "receptionist", "staff"].includes(who) ? { role: who } : {};
};

const userIdsFor = async (q) => {
  const rx = new RegExp(esc(q), "i");
  const users = await User.find({ role: { $in: ["doctor", "receptionist", "staff"] }, $or: [{ name: rx }, { hospitalId: rx }] })
    .select("_id")
    .limit(100)
    .lean();
  return users.map((u) => u._id);
};

const buildSummary = (approved, year) => {
  const byMonth = Array(12).fill(0);
  const byType = {};
  for (const l of approved) {
    const m = monthDaysForYear(l.from, l.to, year);
    const sum = m.reduce((a, b) => a + b, 0);
    if (!sum) continue;
    m.forEach((v, i) => (byMonth[i] += v));
    byType[l.type] = (byType[l.type] || 0) + sum;
  }
  return { year, byMonth, totalDays: byMonth.reduce((a, b) => a + b, 0), byType };
};

// ---------- apply / my ----------
// POST /api/leaves   { type, from, to, reason }
exports.apply = async (req, res) => {
  try {
    const { from, to } = req.body || {};
    const type = TYPES.includes(req.body?.type) ? req.body.type : "casual";
    if (!isDate(from) || !isDate(to)) throw fail(400, "Please select valid dates");
    if (from < S.getTodayStr()) throw fail(400, "Leave cannot start in the past");
    if (to < from) throw fail(400, "End date cannot be before the start date");
    const days = daysBetween(from, to);
    if (days > MAX_DAYS) throw fail(400, `You can apply for up to ${MAX_DAYS} days at a time`);
    const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
    if (reason.length < 5 || reason.length > 500) throw fail(400, "Please write a reason (5 to 500 characters)");

    const clash = await Leave.findOne({
      user: req.user._id, status: { $in: ["pending", "approved"] }, from: { $lte: to }, to: { $gte: from },
    });
    if (clash) throw fail(409, `You already have a ${clash.status} leave on ${describe(clash)}`);

    const leave = await Leave.create({
      user: req.user._id, role: req.user.role, staffType: req.user.staffType, from, to, days, type, reason,
    });
    res.status(201).json(leave);
  } catch (error) {
    sendError(res, error, "Could not submit the leave");
  }
};

// GET /api/leaves/my?year=2026|all&month=10
exports.getMy = async (req, res) => {
  try {
    const items = await Leave.find({ user: req.user._id, ...periodFilter(req.query) }).sort({ from: -1 }).limit(300).lean();

    const sy = req.query.year === "all" ? thisYear() : toInt(req.query.year, 2000, 2100) || thisYear();
    const [a, b] = rangeOf(sy);
    const [approved, pending, allApproved] = await Promise.all([
      Leave.find({ user: req.user._id, status: "approved", from: { $lte: b }, to: { $gte: a } }).select("from to type").lean(),
      Leave.countDocuments({ user: req.user._id, status: "pending" }),
      Leave.find({ user: req.user._id, status: "approved" }).select("days").lean(),
    ]);
    res.json({
      items,
      summary: { ...buildSummary(approved, sy), pending, allTimeDays: allApproved.reduce((s, l) => s + l.days, 0) },
    });
  } catch (error) {
    sendError(res, error, "Could not load your leaves");
  }
};

// GET /api/leaves/impact?from=&to=   (doctor: kitne patients ki booking in dinon mein hai)
exports.impactForMe = async (req, res) => {
  try {
    const { from, to } = req.query;
    if (!isDate(from) || !isDate(to) || to < from) return res.json({ count: 0 });
    res.json({ count: await countAffected(req.user._id, from, to) });
  } catch (error) {
    sendError(res, error, "Could not check bookings");
  }
};

// PUT /api/leaves/:id/cancel
exports.cancelMine = async (req, res) => {
  try {
    validId(req.params.id);
    const leave = await Leave.findOne({ _id: req.params.id, user: req.user._id });
    if (!leave) throw fail(404, "Leave not found");
    const ok = leave.status === "pending" || (leave.status === "approved" && leave.from > S.getTodayStr());
    if (!ok) throw fail(400, "This leave can no longer be cancelled");
    leave.status = "cancelled";
    await leave.save();
    res.json({ message: "Leave cancelled" });
  } catch (error) {
    sendError(res, error, "Could not cancel the leave");
  }
};

// ---------- booking pages ke liye (koi bhi logged-in user) ----------
// GET /api/leaves/doctors-on-leave : abhi ya agle 30 din mein leave wale doctors
exports.doctorsOnLeave = async (req, res) => {
  try {
    const today = S.getTodayStr();
    const rows = await Leave.find({ role: "doctor", status: "approved", to: { $gte: today }, from: { $lte: S.addDays(today, 30) } })
      .sort({ from: 1 })
      .select("user from to")
      .lean();
    const seen = new Set();
    const out = [];
    for (const r of rows) {
      const id = String(r.user);
      if (seen.has(id)) continue; // sabse paas wali leave
      seen.add(id);
      out.push({ doctorId: id, from: r.from, to: r.to });
    }
    res.json(out);
  } catch (error) {
    sendError(res, error, "Could not load leave info");
  }
};

// ---------- admin ----------
// GET /api/leaves?status=&who=&q=&year=&month=&page=
exports.adminList = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = 20;
    const filter = { ...periodFilter(req.query), ...whoFilter(req.query.who) };
    if (["pending", "approved", "rejected", "cancelled"].includes(req.query.status)) filter.status = req.query.status;
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (q) filter.user = { $in: await userIdsFor(q) };

    const [items, total] = await Promise.all([
      Leave.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("user", "name hospitalId role staffType specialization email")
        .populate("reviewedBy", "name")
        .lean(),
      Leave.countDocuments(filter),
    ]);

    const today = S.getTodayStr();
    for (const l of items) {
      if (l.status === "pending" && l.role === "doctor" && l.user) {
        l.impactCount = await countAffected(l.user._id, l.from > today ? l.from : today, l.to);
      }
    }
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (error) {
    sendError(res, error, "Could not load leaves");
  }
};

// GET /api/leaves/admin/summary?year=&month=&who=&q=   (har bande ke approved din)
exports.adminSummary = async (req, res) => {
  try {
    const year = toInt(req.query.year, 2000, 2100) || thisYear();
    const month = toInt(req.query.month, 1, 12);
    const [a, b] = rangeOf(year);
    const filter = { status: "approved", from: { $lte: b }, to: { $gte: a }, ...whoFilter(req.query.who) };
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (q) filter.user = { $in: await userIdsFor(q) };

    const leaves = await Leave.find(filter).select("user from to").lean();
    const by = new Map();
    for (const l of leaves) {
      const k = String(l.user);
      const row = by.get(k) || { user: l.user, byMonth: Array(12).fill(0) };
      monthDaysForYear(l.from, l.to, year).forEach((v, i) => (row.byMonth[i] += v));
      by.set(k, row);
    }
    const users = await User.find({ _id: { $in: [...by.values()].map((r) => r.user) } })
      .select("name hospitalId role staffType specialization")
      .lean();
    const um = Object.fromEntries(users.map((u) => [String(u._id), u]));

    const rows = [...by.values()]
      .map((r) => {
        const yearDays = r.byMonth.reduce((s, v) => s + v, 0);
        return { user: um[String(r.user)], yearDays, monthDays: month ? r.byMonth[month - 1] : null, byMonth: r.byMonth };
      })
      .filter((r) => r.user && r.yearDays > 0)
      .sort((x, y) => y.yearDays - x.yearDays)
      .slice(0, 200);
    res.json({ year, month, rows });
  } catch (error) {
    sendError(res, error, "Could not load the summary");
  }
};

// GET /api/leaves/stats   (admin, navbar badge + aaj kaun leave par hai)
exports.adminStats = async (req, res) => {
  try {
    const today = S.getTodayStr();
    const [pending, onToday] = await Promise.all([
      Leave.countDocuments({ status: "pending" }),
      Leave.find({ status: "approved", from: { $lte: today }, to: { $gte: today } })
        .populate("user", "name hospitalId role staffType specialization")
        .select("user from to")
        .limit(50)
        .lean(),
    ]);
    res.json({ pending, onLeaveToday: onToday.filter((l) => l.user) });
  } catch (error) {
    sendError(res, error, "Could not load stats");
  }
};

// PUT /api/leaves/:id/review   { action: "approve" | "reject", note }
exports.review = async (req, res) => {
  try {
    validId(req.params.id);
    const action = req.body?.action;
    const note = typeof req.body?.note === "string" ? req.body.note.trim().slice(0, 300) : "";
    if (!["approve", "reject"].includes(action)) throw fail(400, "Invalid action");
    if (action === "reject" && note.length < 3) throw fail(400, "Please write a reason for rejecting");

    const leave = await Leave.findOneAndUpdate(
      { _id: req.params.id, status: "pending" },
      { $set: { status: action === "approve" ? "approved" : "rejected", reviewedBy: req.user._id, reviewedAt: new Date(), adminNote: note || undefined } },
      { new: true }
    ).populate("user", "name email role");
    if (!leave) throw fail(409, "This request was already reviewed or does not exist");

    let result = null;
    if (action === "approve" && leave.role === "doctor" && leave.user) {
      const today = S.getTodayStr();
      result = await cancelBookingsForLeave(leave.user, leave.from > today ? leave.from : today, leave.to);
      leave.cancelledBookings = result.cancelled;
      await leave.save();
    }

    if (leave.user?.email) {
      const approved = action === "approve";
      sendMailSafe({
        to: leave.user.email,
        subject: `Your leave was ${approved ? "approved" : "rejected"}`,
        html: layout(
          `Leave ${approved ? "approved" : "rejected"}`,
          `<p>Hello ${escHtml(leave.user.name)},</p><p>Your leave request for <strong>${escHtml(describe(leave))}</strong> was <strong>${approved ? "approved" : "rejected"}</strong>.</p>${
            note ? `<p>Note from admin: ${escHtml(note)}</p>` : ""
          }`
        ),
      });
    }
    res.json({ leave, result });
  } catch (error) {
    sendError(res, error, "Could not review the leave");
  }
};