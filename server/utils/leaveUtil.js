const Leave = require("../models/Leave");

const MAX_DAYS = 60;
const isDate = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || "")) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;
};
const daysBetween = (from, to) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000) + 1;
const fmtDMY = (s) => {
  const [y, m, d] = s.split("-");
  return `${d}/${m}/${y}`;
};
const describe = (lv) => (lv.from === lv.to ? fmtDMY(lv.from) : `${fmtDMY(lv.from)} to ${fmtDMY(lv.to)}`);

// Is din ki approved leave (agar ho)
const leaveOn = (userId, dateStr) =>
  Leave.findOne({ user: userId, status: "approved", from: { $lte: dateStr }, to: { $gte: dateStr } })
    .select("from to")
    .lean();

const leavesInRange = (userId, from, to) =>
  Leave.find({ user: userId, status: "approved", from: { $lte: to }, to: { $gte: from } })
    .select("from to")
    .sort({ from: 1 })
    .lean();

const idsOnLeave = async (ids, dateStr) => {
  const rows = await Leave.find({ user: { $in: ids }, status: "approved", from: { $lte: dateStr }, to: { $gte: dateStr } })
    .select("user")
    .lean();
  return new Set(rows.map((r) => String(r.user)));
};

// Ek leave ke din 12 mahino mein baant ke (diye hue saal ke liye)
const monthDaysForYear = (from, to, year) => {
  const arr = Array(12).fill(0);
  const end = Date.parse(`${to}T00:00:00Z`);
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= end; t += 86400000) {
    const d = new Date(t);
    if (d.getUTCFullYear() === year) arr[d.getUTCMonth()] += 1;
  }
  return arr;
};

module.exports = { MAX_DAYS, isDate, daysBetween, fmtDMY, describe, leaveOn, leavesInRange, idsOnLeave, monthDaysForYear };