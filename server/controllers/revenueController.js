const Appointment = require("../models/Appointment");
const PharmacyDispense = require("../models/PharmacyDispense");
const MedicineOrder = require("../models/MedicineOrder");
const RoomBooking = require("../models/RoomBooking");
const Refund = require("../models/Refund");
const S = require("../utils/slotTime");

const TZ = "Asia/Kolkata";
const DAY_MS = 86400000;

// Kamai ke har source ka pipeline: { date (IST din), amount, method } wali rows deta hai
const sources = {
  // Consultation: jo paisa aaya (baad mein refund hua ho to bhi, refund alag se ghatta hai)
  consultation: (start, end) =>
    Appointment.aggregate([
      { $match: { createdAt: { $gte: start, $lt: end }, paymentStatus: { $in: ["paid", "refunded", "refund_pending"] } } },
      { $lookup: { from: "users", localField: "doctor", foreignField: "_id", as: "doc" } },
      {
        $project: {
          createdAt: 1, doctor: 1, method: { $ifNull: ["$paymentMethod", "online"] },
          amount: { $ifNull: ["$amountPaid", { $ifNull: [{ $arrayElemAt: ["$doc.fees", 0] }, 0] }] },
        },
      },
    ]),
  pharmacy: (start, end) =>
    PharmacyDispense.aggregate([
      { $match: { createdAt: { $gte: start, $lt: end }, paymentStatus: "paid" } },
      { $project: { createdAt: 1, amount: "$totalAmount", method: { $ifNull: ["$paymentMethod", "cash"] } } },
    ]),
  medicineOrders: (start, end) =>
    MedicineOrder.aggregate([
      { $match: { createdAt: { $gte: start, $lt: end }, paymentStatus: "paid" } },
      { $project: { createdAt: 1, amount: "$totalAmount", method: "online" } },
    ]),
  rooms: (start, end) =>
    RoomBooking.aggregate([
      { $match: { createdAt: { $gte: start, $lt: end }, paymentStatus: "paid" } },
      { $lookup: { from: "rooms", localField: "room", foreignField: "_id", as: "r" } },
      {
        $project: {
          createdAt: 1, method: "online",
          amount: {
            $multiply: [
              { $max: [1, { $ceil: { $divide: [{ $subtract: ["$toDate", "$fromDate"] }, DAY_MS] } }] },
              { $ifNull: [{ $arrayElemAt: ["$r.pricePerDay", 0] }, 0] },
            ],
          },
        },
      },
    ]),
};

const SOURCE_LABELS = { consultation: "Consultations", pharmacy: "Pharmacy counter", medicineOrders: "Medicine orders", rooms: "Rooms & beds" };

const round = (n) => Math.round((n || 0) * 100) / 100;
const dayStr = (d) => new Date(d).toLocaleDateString("en-CA", { timeZone: TZ });

const refundsBetween = async (start, end) => {
  const r = await Refund.aggregate([
    { $match: { createdAt: { $gte: start, $lt: end }, status: "processed" } },
    { $group: { _id: null, amount: { $sum: "$amount" }, count: { $sum: 1 } } },
  ]);
  return { amount: round(r[0]?.amount), count: r[0]?.count || 0 };
};

const grossBetween = async (start, end) => {
  let total = 0;
  for (const fn of Object.values(sources)) {
    for (const row of await fn(start, end)) total += row.amount || 0;
  }
  return round(total);
};

const kpi = async (start, end) => {
  const [gross, refunds] = await Promise.all([grossBetween(start, end), refundsBetween(start, end)]);
  return { gross, refunds: refunds.amount, net: round(gross - refunds.amount) };
};

// GET /api/admin/revenue?days=30
exports.getRevenue = async (req, res) => {
  try {
    const days = [7, 30, 90, 365].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
    const today = S.getTodayStr();
    const end = S.dayRange(today).end;
    const fromStr = S.addDays(today, -(days - 1));
    const start = S.dayRange(fromStr).start;

    // ---------- KPI cards: aaj, pichle 7 din, is mahine ----------
    const monthStart = S.dayRange(`${today.slice(0, 8)}01`).start;
    const [kToday, kWeek, kMonth] = await Promise.all([
      kpi(S.dayRange(today).start, end),
      kpi(S.dayRange(S.addDays(today, -6)).start, end),
      kpi(monthStart, end),
    ]);

    // ---------- Range ka poora data ----------
    const bySource = {};
    for (const [key, fn] of Object.entries(sources)) bySource[key] = await fn(start, end);

    // Roz ki kamai (har source alag line)
    const daily = {};
    for (let i = 0; i < days; i++) {
      const d = S.addDays(fromStr, i);
      daily[d] = { date: d, consultation: 0, pharmacy: 0, medicineOrders: 0, rooms: 0, total: 0 };
    }
    const methods = { online: 0, cash: 0 };
    const sourceTotals = {};
    for (const [key, rows] of Object.entries(bySource)) {
      sourceTotals[key] = 0;
      for (const r of rows) {
        const d = dayStr(r.createdAt);
        if (daily[d]) {
          daily[d][key] += r.amount || 0;
          daily[d].total += r.amount || 0;
        }
        sourceTotals[key] += r.amount || 0;
        methods[r.method === "cash" ? "cash" : "online"] += r.amount || 0;
      }
    }

    // Doctor-wise consultation kamai (top 10)
    const docMap = {};
    for (const r of bySource.consultation) {
      const k = String(r.doctor);
      docMap[k] = docMap[k] || { amount: 0, count: 0 };
      docMap[k].amount += r.amount || 0;
      docMap[k].count += 1;
    }
    const User = require("../models/User");
    const topIds = Object.entries(docMap).sort((a, b) => b[1].amount - a[1].amount).slice(0, 10);
    const docs = await User.find({ _id: { $in: topIds.map(([id]) => id) } }).select("name specialization").lean();
    const docName = Object.fromEntries(docs.map((d) => [String(d._id), d]));
    const byDoctor = topIds.map(([id, v]) => ({
      name: docName[id]?.name || "Removed doctor",
      specialization: docName[id]?.specialization || "",
      amount: round(v.amount),
      count: v.count,
    }));

    // Sabse busy time: booking kis din / kis ghante hoti hai (IST)
    const heat = await Appointment.aggregate([
      { $match: { createdAt: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: { dow: { $dayOfWeek: { date: "$createdAt", timezone: TZ } }, hour: { $hour: { date: "$createdAt", timezone: TZ } } },
          count: { $sum: 1 },
        },
      },
    ]);

    // Appointments ka haal
    const statusAgg = await Appointment.aggregate([
      { $match: { createdAt: { $gte: start, $lt: end } } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);
    const status = Object.fromEntries(statusAgg.map((s) => [s._id, s.count]));
    const totalAppts = statusAgg.reduce((a, s) => a + s.count, 0);

    const refunds = await refundsBetween(start, end);
    const gross = round(Object.values(sourceTotals).reduce((a, b) => a + b, 0));

    res.json({
      range: { days, from: fromStr, to: today },
      kpis: { today: kToday, week: kWeek, month: kMonth },
      totals: { gross, refunds: refunds.amount, refundCount: refunds.count, net: round(gross - refunds.amount) },
      daily: Object.values(daily).map((d) => ({
        ...d,
        consultation: round(d.consultation), pharmacy: round(d.pharmacy),
        medicineOrders: round(d.medicineOrders), rooms: round(d.rooms), total: round(d.total),
      })),
      bySource: Object.entries(sourceTotals).map(([key, amount]) => ({ key, label: SOURCE_LABELS[key], amount: round(amount) })),
      methods: { online: round(methods.online), cash: round(methods.cash) },
      byDoctor,
      heatmap: heat.map((h) => ({ dow: h._id.dow, hour: h._id.hour, count: h.count })), // dow: 1 = Sunday
      appointments: {
        total: totalAppts,
        completed: status.completed || 0,
        cancelled: status.cancelled || 0,
        cancellationRate: totalAppts ? Math.round(((status.cancelled || 0) / totalAppts) * 1000) / 10 : 0,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load revenue" });
  }
};
