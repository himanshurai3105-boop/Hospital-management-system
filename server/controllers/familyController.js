const mongoose = require("mongoose");
const FamilyMember = require("../models/FamilyMember");
const { RELATIONS } = require("../models/FamilyMember");
const Appointment = require("../models/Appointment");
const Report = require("../models/Report");
const LabOrder = require("../models/LabOrder");
const PackageBooking = require("../models/PackageBooking");
const S = require("../utils/slotTime");

const MAX_MEMBERS = 8;
const fail = (status, message) => Object.assign(new Error(message), { status });
const sendError = (res, error, fallback) => {
  if (error.status) return res.status(error.status).json({ message: error.message });
  if (error.name === "ValidationError") {
    const first = Object.values(error.errors)[0];
    return res.status(400).json({ message: first?.message || "Please check the details" });
  }
  console.error(error);
  return res.status(500).json({ message: fallback });
};

const clean = (b = {}) => {
  const name = String(b.name || "").trim().slice(0, 60);
  if (!name) throw fail(400, "Name is required");
  if (!RELATIONS.includes(b.relation)) throw fail(400, "Please choose a relation");
  const out = { name, relation: b.relation };
  if (b.age !== undefined && b.age !== null && b.age !== "") {
    const age = Number(b.age);
    if (!Number.isInteger(age) || age < 0 || age > 120) throw fail(400, "Age must be between 0 and 120");
    out.age = age;
  }
  if (b.gender) {
    if (!["male", "female", "other"].includes(b.gender)) throw fail(400, "Invalid gender");
    out.gender = b.gender;
  }
  if (b.phone) {
    const phone = String(b.phone).replace(/\D/g, "").slice(-10);
    if (!/^[6-9]\d{9}$/.test(phone)) throw fail(400, "Please enter a valid 10-digit phone number");
    out.phone = phone;
  }
  return out;
};

// GET /api/family
exports.list = async (req, res) => {
  try {
    const members = await FamilyMember.find({ owner: req.user._id, isActive: true }).sort({ createdAt: 1 }).lean();
    res.json(members);
  } catch (error) {
    sendError(res, error, "Could not load family members");
  }
};

// POST /api/family
exports.create = async (req, res) => {
  try {
    if ((await FamilyMember.countDocuments({ owner: req.user._id, isActive: true })) >= MAX_MEMBERS) {
      throw fail(400, `You can add up to ${MAX_MEMBERS} family members.`);
    }
    const m = await FamilyMember.create({ ...clean(req.body), owner: req.user._id });
    res.status(201).json(m);
  } catch (error) {
    sendError(res, error, "Could not add family member");
  }
};

// PUT /api/family/:id  (purani bookings/reports mein naam wahi rehta hai jo us waqt tha)
exports.update = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw fail(404, "Family member not found");
    const data = clean(req.body);
    const $unset = {};
    for (const k of ["age", "gender", "phone"]) if (data[k] === undefined) $unset[k] = 1;
    const m = await FamilyMember.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id, isActive: true },
      Object.keys($unset).length ? { $set: data, $unset } : { $set: data },
      { new: true, runValidators: true }
    );
    if (!m) throw fail(404, "Family member not found");
    res.json(m);
  } catch (error) {
    sendError(res, error, "Could not update family member");
  }
};

// DELETE /api/family/:id  (record chhupa dete hain, mitate nahi: purani reports judi rehti hain)
exports.remove = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw fail(404, "Family member not found");
    const m = await FamilyMember.findOne({ _id: req.params.id, owner: req.user._id, isActive: true });
    if (!m) throw fail(404, "Family member not found");
    const upcoming = await Appointment.exists({
      patient: req.user._id,
      "forMember.member": m._id,
      status: { $in: ["pending", "waiting", "confirmed"] },
      date: { $gte: S.dayRange(S.getTodayStr()).start },
    });
    if (upcoming) throw fail(409, `${m.name} has an upcoming appointment. Cancel it first, then remove.`);
    m.isActive = false;
    await m.save();
    res.json({ message: "Family member removed" });
  } catch (error) {
    sendError(res, error, "Could not remove family member");
  }
};

// GET /api/family/timeline?member=all|self|<memberId>
// Ek vyakti (ya poore ghar) ki visits, prescriptions aur lab results, sab ek list mein
exports.timeline = async (req, res) => {
  try {
    const member = String(req.query.member || "all");
    const filter = { patient: req.user._id };
    if (member === "self") filter["forMember.member"] = null;
    else if (member !== "all") {
      if (!mongoose.isValidObjectId(member)) throw fail(400, "Invalid family member");
      const ok = await FamilyMember.exists({ _id: member, owner: req.user._id });
      if (!ok) throw fail(404, "Family member not found");
      filter["forMember.member"] = new mongoose.Types.ObjectId(member);
    }

    const [appts, reports, labs, checkups] = await Promise.all([
      Appointment.find({ ...filter, status: { $ne: "pending" } })
        .select("date timeSlot status bookingType doctor amountPaid paymentStatus refundAmount reason forMember createdAt")
        .populate("doctor", "name specialization")
        .sort({ date: -1 })
        .limit(300)
        .lean(),
      Report.find(filter)
        .select("doctor diagnosis prescription followUpDate prescribedMedicines forMember appointment createdAt verifyCode")
        .populate("doctor", "name specialization")
        .populate("prescribedMedicines.medicine", "name")
        .sort({ createdAt: -1 })
        .limit(300)
        .lean(),
      LabOrder.find({ ...filter, status: { $ne: "cancelled" } })
        .select("testName category status priority result.values result.remarks result.submittedAt forMember report createdAt doctor")
        .populate("doctor", "name")
        .sort({ createdAt: -1 })
        .limit(300)
        .lean(),
      PackageBooking.find(filter)
        .select("snapshot.name snapshot.tests date slot status amountPaid refundAmount forMember")
        .sort({ date: -1 })
        .limit(100)
        .lean(),
    ]);

    const who = (x) => (x.forMember?.member ? { id: String(x.forMember.member), name: x.forMember.name, relation: x.forMember.relation } : { id: "self" });

    const events = [
      ...appts.map((a) => ({
        type: "visit",
        id: String(a._id),
        at: a.date,
        who: who(a),
        doctor: a.doctor ? { name: a.doctor.name, specialization: a.doctor.specialization } : null,
        status: a.status,
        bookingType: a.bookingType,
        slot: a.timeSlot,
        reason: a.reason || "",
        amountPaid: a.amountPaid || 0,
        paymentStatus: a.paymentStatus,
        refundAmount: a.refundAmount || 0,
      })),
      ...reports.map((r) => ({
        type: "prescription",
        id: String(r._id),
        at: r.createdAt,
        who: who(r),
        doctor: r.doctor ? { name: r.doctor.name, specialization: r.doctor.specialization } : null,
        diagnosis: r.diagnosis,
        advice: r.prescription || "",
        followUpDate: r.followUpDate || null,
        medicines: (r.prescribedMedicines || []).map((m) => ({ name: m.medicine?.name || "Medicine", quantity: m.quantity })),
      })),
      ...labs.map((l) => ({
        type: "lab",
        id: String(l._id),
        at: l.result?.submittedAt || l.createdAt,
        who: who(l),
        doctor: l.doctor ? { name: l.doctor.name } : null,
        testName: l.testName,
        status: l.status,
        priority: l.priority,
        values: l.status === "completed" ? l.result?.values || [] : [],
        remarks: l.status === "completed" ? l.result?.remarks || "" : "",
      })),
      ...checkups.map((c) => ({
        type: "checkup",
        id: String(c._id),
        at: new Date(`${c.date}T${c.slot}:00+05:30`),
        who: who(c),
        packageName: c.snapshot?.name || "Health check-up",
        testCount: c.snapshot?.tests?.length || 0,
        status: c.status,
        slot: c.slot,
        amountPaid: c.amountPaid || 0,
        refundAmount: c.refundAmount || 0,
      })),
    ].sort((a, b) => new Date(b.at) - new Date(a.at));

    res.json({ events });
  } catch (error) {
    sendError(res, error, "Could not load health records");
  }
};
