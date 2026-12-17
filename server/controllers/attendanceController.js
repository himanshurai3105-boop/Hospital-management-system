const mongoose = require("mongoose");
const Attendance = require("../models/Attendance");
const AttendanceSettings = require("../models/AttendanceSettings");
const User = require("../models/User");
const Leave = require("../models/Leave");
const S = require("../utils/slotTime");
const { distanceMeters, validLatLng } = require("../utils/geo");

const STAFF_ROLES = ["doctor", "receptionist", "staff"];
// Raat ki shift (10 PM - 6 AM) ke liye: check-out pichhle itne ghante ki khuli check-in band karta hai
const OPEN_HOURS = 20;

const fail = (status, message) => Object.assign(new Error(message), { status });
const sendError = (res, error, fallback) => {
  if (error.status) return res.status(error.status).json({ message: error.message });
  console.error(error);
  res.status(500).json({ message: fallback });
};

const getSettings = async () => (await AttendanceSettings.findOne({ key: "main" }).lean()) || { radius: 100, maxAccuracy: 100 };
const hasLocation = (s) => validLatLng(s.lat, s.lng);

// Phone ki location hospital ke paas hai ya nahi (yahi asli jaanch hai; client ki baat nahi maante)
const checkPlace = (settings, body) => {
  if (!hasLocation(settings)) throw fail(503, "The hospital location is not set yet. Please ask the admin to set it.");
  const lat = Number(body?.lat);
  const lng = Number(body?.lng);
  const accuracy = Number(body?.accuracy);
  if (!validLatLng(lat, lng)) throw fail(400, "Your location could not be read. Please allow location access and try again.");
  if (!Number.isFinite(accuracy) || accuracy <= 0) throw fail(400, "Your location could not be read. Please try again.");
  if (accuracy > settings.maxAccuracy) {
    throw fail(422, `Your phone's location is not precise enough right now (about ±${Math.round(accuracy)} m). Turn on GPS or precise location, step near a window and try again.`);
  }
  const distance = distanceMeters({ lat: settings.lat, lng: settings.lng }, { lat, lng });
  if (distance > settings.radius) {
    throw fail(403, `You are about ${Math.round(distance)} m from the hospital. Attendance works only within ${settings.radius} m of the hospital.`);
  }
  return { at: new Date(), lat, lng, accuracy: Math.round(accuracy), distance: Math.round(distance) };
};

const timeText = (d) => new Date(d).toLocaleTimeString("en-IN", { timeZone: S.TZ, hour: "numeric", minute: "2-digit" });

const openRecord = (userId) =>
  Attendance.findOne({
    user: userId,
    checkOut: { $exists: false },
    "checkIn.at": { $gte: new Date(Date.now() - OPEN_HOURS * 3600 * 1000) },
  }).sort({ "checkIn.at": -1 });

// ---------- POST /api/attendance/check-in ----------
exports.checkIn = async (req, res) => {
  try {
    const settings = await getSettings();
    const punch = checkPlace(settings, req.body);
    const date = S.getTodayStr();
    try {
      const rec = await Attendance.create({ user: req.user._id, role: req.user.role, date, checkIn: punch });
      res.status(201).json({ message: `Checked in at ${timeText(punch.at)}`, record: rec });
    } catch (e) {
      if (e.code === 11000) {
        const ex = await Attendance.findOne({ user: req.user._id, date }).lean();
        throw fail(409, `You already checked in today at ${timeText(ex?.checkIn?.at || new Date())}.`);
      }
      throw e;
    }
  } catch (error) {
    sendError(res, error, "Could not check in");
  }
};

// ---------- POST /api/attendance/check-out ----------
exports.checkOut = async (req, res) => {
  try {
    const settings = await getSettings();
    const punch = checkPlace(settings, req.body);
    const open = await openRecord(req.user._id);
    if (!open) throw fail(400, "You have not checked in yet.");
    // Do baar dabaane par bhi ek hi check-out
    const saved = await Attendance.findOneAndUpdate(
      { _id: open._id, checkOut: { $exists: false } },
      { $set: { checkOut: punch } },
      { new: true }
    );
    if (!saved) throw fail(409, "You have already checked out.");
    res.json({ message: `Checked out at ${timeText(punch.at)}`, record: saved });
  } catch (error) {
    sendError(res, error, "Could not check out");
  }
};

const monthRange = (month) => {
  const m = /^\d{4}-(0[1-9]|1[0-2])$/.test(month || "") ? month : S.getTodayStr().slice(0, 7);
  return { month: m, from: `${m}-01`, to: `${m}-31` };
};
const minutesOf = (r) => (r.checkIn?.at && r.checkOut?.at ? Math.max(0, Math.round((new Date(r.checkOut.at) - new Date(r.checkIn.at)) / 60000)) : 0);

// ---------- GET /api/attendance/me?month=YYYY-MM ----------
exports.me = async (req, res) => {
  try {
    const { month, from, to } = monthRange(req.query.month);
    const [settings, records, open, today] = await Promise.all([
      getSettings(),
      Attendance.find({ user: req.user._id, date: { $gte: from, $lte: to } }).sort({ date: -1 }).lean(),
      openRecord(req.user._id),
      Attendance.findOne({ user: req.user._id, date: S.getTodayStr() }).lean(),
    ]);
    res.json({
      month,
      today: S.getTodayStr(),
      radius: settings.radius,
      locationSet: hasLocation(settings),
      open: open ? { _id: open._id, date: open.date, checkIn: open.checkIn } : null,
      todayRecord: today,
      records: records.map((r) => ({ ...r, minutes: minutesOf(r) })),
      totals: { days: records.length, minutes: records.reduce((s, r) => s + minutesOf(r), 0) },
    });
  } catch (error) {
    sendError(res, error, "Could not load your attendance");
  }
};

const staffUsers = () =>
  User.find({ role: { $in: STAFF_ROLES }, isActive: { $ne: false } })
    .select("name role staffType specialization hospitalId shiftType")
    .sort({ role: 1, name: 1 })
    .lean();

// ---------- GET /api/attendance/day?date=YYYY-MM-DD  (admin) ----------
exports.day = async (req, res) => {
  try {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(req.query.date || "") ? req.query.date : S.getTodayStr();
    const [users, records, leaves] = await Promise.all([
      staffUsers(),
      Attendance.find({ date }).lean(),
      Leave.find({ status: "approved", from: { $lte: date }, to: { $gte: date } }).select("user type").lean(),
    ]);
    const byUser = new Map(records.map((r) => [String(r.user), r]));
    const onLeave = new Map(leaves.map((l) => [String(l.user), l.type]));
    const rows = users.map((u) => {
      const r = byUser.get(String(u._id));
      const status = r ? (r.checkOut ? "present" : "in") : onLeave.has(String(u._id)) ? "leave" : "absent";
      return { user: u, record: r ? { ...r, minutes: minutesOf(r) } : null, status, leaveType: onLeave.get(String(u._id)) };
    });
    const count = (s) => rows.filter((x) => x.status === s).length;
    res.json({
      date,
      rows,
      summary: { total: rows.length, present: count("present") + count("in"), in: count("in"), leave: count("leave"), absent: count("absent") },
    });
  } catch (error) {
    sendError(res, error, "Could not load attendance");
  }
};

// ---------- GET /api/attendance/month?month=YYYY-MM  (admin) ----------
exports.month = async (req, res) => {
  try {
    const { month, from, to } = monthRange(req.query.month);
    const [users, records] = await Promise.all([staffUsers(), Attendance.find({ date: { $gte: from, $lte: to } }).lean()]);
    const agg = new Map();
    for (const r of records) {
      const k = String(r.user);
      const a = agg.get(k) || { days: 0, minutes: 0, noCheckout: 0, manual: 0 };
      a.days += 1;
      a.minutes += minutesOf(r);
      if (!r.checkOut) a.noCheckout += 1;
      if (r.manual) a.manual += 1;
      agg.set(k, a);
    }
    res.json({
      month,
      rows: users.map((u) => ({ user: u, ...(agg.get(String(u._id)) || { days: 0, minutes: 0, noCheckout: 0, manual: 0 }) })),
    });
  } catch (error) {
    sendError(res, error, "Could not load the monthly report");
  }
};

// ---------- GET/PUT /api/attendance/settings  (admin) ----------
exports.getSettings = async (req, res) => {
  try {
    res.json(await getSettings());
  } catch (error) {
    sendError(res, error, "Could not load settings");
  }
};

exports.saveSettings = async (req, res) => {
  try {
    const lat = Number(req.body?.lat);
    const lng = Number(req.body?.lng);
    const radius = Math.round(Number(req.body?.radius ?? 100));
    const maxAccuracy = Math.round(Number(req.body?.maxAccuracy ?? 100));
    if (!validLatLng(lat, lng)) throw fail(400, "Enter a valid latitude and longitude");
    if (!(radius >= 20 && radius <= 1000)) throw fail(400, "Distance must be between 20 and 1000 metres");
    if (!(maxAccuracy >= 20 && maxAccuracy <= 500)) throw fail(400, "Location accuracy must be between 20 and 500 metres");
    const s = await AttendanceSettings.findOneAndUpdate(
      { key: "main" },
      { $set: { lat, lng, radius, maxAccuracy, updatedBy: req.user._id } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.json(s);
  } catch (error) {
    sendError(res, error, "Could not save settings");
  }
};

// ---------- POST /api/attendance/manual  (admin: GPS na chale to haath se) ----------
// body: { userId, date, in: "HH:MM", out?: "HH:MM", note }
const atIST = (date, hhmm) => new Date(`${date}T${hhmm}:00+05:30`);
exports.manual = async (req, res) => {
  try {
    const { userId, date, note } = req.body || {};
    const tin = req.body?.in;
    const tout = req.body?.out;
    if (!mongoose.isValidObjectId(userId)) throw fail(400, "Choose a staff member");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "") || date > S.getTodayStr()) throw fail(400, "Choose a valid date (not in the future)");
    const hm = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (!hm.test(tin || "")) throw fail(400, "Enter the check-in time");
    if (tout && !hm.test(tout)) throw fail(400, "Enter a valid check-out time");
    if (!String(note || "").trim()) throw fail(400, "Write a short reason (for example: phone GPS not working)");
    const u = await User.findOne({ _id: userId, role: { $in: STAFF_ROLES } }).select("role").lean();
    if (!u) throw fail(404, "Staff member not found");
    const checkIn = { at: atIST(date, tin) };
    let checkOut;
    if (tout) {
      checkOut = { at: atIST(date, tout) };
      // Raat ki shift: check-out agle din subah
      if (checkOut.at <= checkIn.at) checkOut.at = new Date(checkOut.at.getTime() + 24 * 3600 * 1000);
    }
    const set = { role: u.role, checkIn, manual: true, markedBy: req.user._id, note: String(note).trim().slice(0, 200) };
    if (checkOut) set.checkOut = checkOut;
    const rec = await Attendance.findOneAndUpdate(
      { user: userId, date },
      { $set: set, ...(checkOut ? {} : { $unset: { checkOut: 1 } }) },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.json({ message: "Attendance saved", record: rec });
  } catch (error) {
    sendError(res, error, "Could not save attendance");
  }
};

exports._test = { checkPlace, OPEN_HOURS, minutesOf, monthRange };
