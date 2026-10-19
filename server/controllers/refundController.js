const mongoose = require("mongoose");
const Refund = require("../models/Refund");
const User = require("../models/User");
const S = require("../utils/slotTime");
const { retryRefund } = require("../utils/refunds");

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");

// GET /api/refunds/my   (patient)
exports.getMyRefunds = async (req, res) => {
  try {
    const items = await Refund.find({ patient: req.user._id })
      .populate("doctor", "name")
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    res.json(items.map(({ error, paymentId, ...r }) => ({ ...r, paymentRef: paymentId.slice(-6) })));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load refunds" });
  }
};

// GET /api/refunds?status=&reason=&q=&from=&to=&page=   (admin)
exports.listRefunds = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = 20;
    const filter = {};
    if (["processed", "failed"].includes(req.query.status)) filter.status = req.query.status;
    if (req.query.reason) filter.reason = String(req.query.reason);

    const range = {};
    if (isDate(req.query.from)) range.$gte = S.dayRange(req.query.from).start;
    if (isDate(req.query.to)) range.$lt = S.dayRange(req.query.to).end;
    if (Object.keys(range).length) filter.createdAt = range;

    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (q) {
      const rx = new RegExp(esc(q), "i");
      const ids = await User.find({ role: "patient", $or: [{ name: rx }, { hospitalId: rx }] }).select("_id").limit(100).lean();
      filter.$or = [{ patient: { $in: ids.map((u) => u._id) } }, { paymentId: rx }, { razorpayRefundId: rx }];
    }

    const [items, total, grouped] = await Promise.all([
      Refund.find(filter)
        .populate("patient", "name hospitalId")
        .populate("doctor", "name")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Refund.countDocuments(filter),
      Refund.aggregate([{ $match: filter }, { $group: { _id: "$status", n: { $sum: 1 }, amount: { $sum: "$amount" } } }]),
    ]);

    const totals = { processedAmount: 0, processedCount: 0, failedCount: 0 };
    for (const g of grouped) {
      if (g._id === "processed") { totals.processedAmount = g.amount; totals.processedCount = g.n; }
      if (g._id === "failed") totals.failedCount = g.n;
    }
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)), totals });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load refunds" });
  }
};

// POST /api/refunds/:id/retry   (admin)
exports.retry = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid refund" });
    const record = await Refund.findOne({ _id: req.params.id, status: "failed" });
    if (!record) return res.status(404).json({ message: "Failed refund not found" });
    const r = await retryRefund(record);
    if (!r.ok) return res.status(502).json({ message: `Refund failed again: ${r.error}` });
    res.json({ message: "Refund processed" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not retry the refund" });
  }
};