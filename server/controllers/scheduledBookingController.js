const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const User = require("../models/User"); // agar doctor model ka path/naam alag hai to badal do
const S = require("../utils/slotTime");
const { leaveOn, leavesInRange, idsOnLeave, describe } = require("../utils/leaveUtil");
const { signatureOk, paymentAlreadyUsed, verifyPayment } = require("../utils/payments");
const { notifyBooking } = require("../utils/notify");
const { resolveMember, personFilter } = require("../utils/family");
const { onlineFee } = require("../utils/pricing");

const ACTIVE = { $nin: ["cancelled"] };

// { "doctorId|YYYY-MM-DD": [startMinutes] }
const loadBooked = async (doctorIds, fromStr, toStr) => {
  const appts = await Appointment.find({
    doctor: { $in: doctorIds },
    date: { $gte: S.dayRange(fromStr).start, $lt: S.dayRange(toStr).end },
    status: ACTIVE,
  }).select("doctor date timeSlot");

  const map = {};
  for (const a of appts) {
    const dateStr = a.date.toLocaleDateString("en-CA", { timeZone: S.TZ });
    const start = S.parseStartMinutes(a.timeSlot);
    if (start === null) continue;
    const key = `${a.doctor}|${dateStr}`;
    (map[key] = map[key] || []).push(start);
  }
  return map;
};

const countFree = (day) => day.filter((s) => s.available).length;

const getScheduledDoctor = async (doctorId) => {
  if (!mongoose.isValidObjectId(doctorId)) return null;
  return User.findOne({ _id: doctorId, role: "doctor", bookingType: "scheduled", isActive: { $ne: false } });
};

// ---------- GET /scheduled/overview/:doctorId ----------
exports.getOverview = async (req, res) => {
  try {
    const doctor = await getScheduledDoctor(req.params.doctorId);
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });

    const today = S.getTodayStr();
    const last = S.addDays(today, S.WINDOW_DAYS - 1);
    const booked = await loadBooked([doctor._id], today, last);
    const leaves = await leavesInRange(doctor._id, today, last);

    const result = [];
    for (let i = 0; i < S.WINDOW_DAYS; i++) {
      const date = S.addDays(today, i);
      const day = S.buildDay(date, booked[`${doctor._id}|${date}`] || []);
            const lv = leaves.find((l) => l.from <= date && date <= l.to);
      result.push({ date, availableSlots: lv ? 0 : countFree(day), onLeave: !!lv });
    }
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not load calendar" });
  }
};

// ---------- GET /scheduled/availability/:doctorId?date= ----------
exports.getAvailability = async (req, res) => {
  try {
    const { date } = req.query;
    if (!S.isDateInWindow(date)) return res.status(400).json({ message: "Invalid date" });

    const doctor = await getScheduledDoctor(req.params.doctorId);
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });
    const lv = await leaveOn(doctor._id, date);
    if (lv) {
      return res.json({ slots: S.buildDay(date, []).map((s) => ({ ...s, available: false })), onLeave: { from: lv.from, to: lv.to } });
    }
    const booked = await loadBooked([doctor._id], date, date);
    res.json({ slots: S.buildDay(date, booked[`${doctor._id}|${date}`] || []) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not load slots" });
  }
};

// ---------- GET /scheduled/free-doctors?specialization=&date=&exclude= ----------
exports.getFreeDoctors = async (req, res) => {
  try {
    const { specialization, date, exclude } = req.query;
    if (!specialization || !S.isDateInWindow(date)) {
      return res.status(400).json({ message: "specialization and valid date required" });
    }
    const filter = { role: "doctor", bookingType: "scheduled", specialization: String(specialization), isActive: { $ne: false } };
    if (mongoose.isValidObjectId(exclude)) filter._id = { $ne: exclude };

    const doctors = await User.find(filter)
      .select("name specialization fees experience avgRating totalReviews bookingType");
    const booked = await loadBooked(doctors.map((d) => d._id), date, date);
        const onLeave = await idsOnLeave(doctors.map((d) => d._id), date);

    const result = doctors
        .filter((d) => !onLeave.has(String(d._id)))
      .map((d) => {
        const free = countFree(S.buildDay(date, booked[`${d._id}|${date}`] || []));
        return { ...d.toObject(), availableSlots: free };
      })
      .filter((d) => d.availableSlots > 0)
      .sort((a, b) => b.availableSlots - a.availableSlots);

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not load doctors" });
  }
};

// ---------- common validation (precheck + book dono use karte hain) ----------
const validateBooking = async ({ patientId, doctorId, date, timeSlot, memberId }) => {
  const who = await resolveMember(patientId, memberId);
  if (who.message) return who;
  if (!S.isDateInWindow(date)) return { status: 400, message: "Invalid date" };
  if (!S.generateSlots().includes(timeSlot)) return { status: 400, message: "Invalid time slot" };
  if (!S.isSlotBookable(date, timeSlot)) {
    return { status: 400, message: "This slot is no longer available. Please pick a later time." };
  }

  const doctor = await getScheduledDoctor(doctorId);
  if (!doctor) return { status: 404, message: "Doctor not found" };
    const lv = await leaveOn(doctor._id, date);
  if (lv) return { status: 409, message: `${doctor.name} is on leave from ${describe(lv)}.` };

  // Ek patient, ek din, ek hi appointment
  const { start, end } = S.dayRange(date);
  // "pending" = reception par online payment adhura chhoda gaya, wo block nahi karta
  const already = await Appointment.findOne({
    ...personFilter(patientId, who.memberId), date: { $gte: start, $lt: end }, status: { $nin: ["cancelled", "pending"] },
  });
  if (already) {
    const whoText = who.snapshot ? `${who.snapshot.name} already has` : "You already have";
    return { status: 409, message: `${whoText} an appointment on this date. Only one appointment per day is allowed.` };
  }

  const booked = await loadBooked([doctor._id], date, date);
  const slotStart = S.parseStartMinutes(timeSlot);
  if (S.isBlocked(slotStart, booked[`${doctor._id}|${date}`] || [])) {
    return { status: 409, message: "This slot was just booked by someone else. Please pick another." };
  }
  return { doctor, who };
};

// ---------- POST /scheduled/precheck  (payment se PEHLE) ----------
exports.precheck = async (req, res) => {
  try {
    const { doctorId, date, timeSlot, familyMemberId } = req.body;
    const v = await validateBooking({ patientId: req.user._id, doctorId, date, timeSlot, memberId: familyMemberId });
    if (v.message) return res.status(v.status).json({ message: v.message });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not verify slot" });
  }
};

const { issueRefund } = require("../utils/refunds");
const tryRefund = async (paymentId, meta = {}) => (await issueRefund({ paymentId, ...meta })).refundId;

// ---------- POST /scheduled/book-with-payment ----------
exports.bookWithPayment = async (req, res) => {
  try {
    const {
      doctorId, date, timeSlot, reason, familyMemberId,
      razorpay_order_id, razorpay_payment_id, razorpay_signature,
    } = req.body;

    // 1. Payment signature verify
    if (!signatureOk(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
      return res.status(400).json({ message: "Payment verification failed" });
    }
    // Purani (pehle se use hui) payment dobara bheji: na booking, na refund
    if (await paymentAlreadyUsed(razorpay_payment_id, razorpay_order_id)) {
      return res.status(409).json({ message: "This payment was already used" });
    }

    // 2. Slot + one-per-day + double booking check
    const v = await validateBooking({ patientId: req.user._id, doctorId, date, timeSlot, memberId: familyMemberId });
    if (v.message) {
      const refundId = await tryRefund(razorpay_payment_id, { patient: req.user._id, doctor: doctorId, reason: "slot_unavailable" });
      return res.status(v.status).json({
        message: `${v.message} ${refundId ? "Your payment will be refunded." : `Payment could not be auto-refunded, contact support (Payment ID: ${razorpay_payment_id}).`}`,
      });
    }

    // 2b. Razorpay se amount check (client chhota order bana ke kam paisa na de)
    try {
      await verifyPayment({
        orderId: razorpay_order_id, paymentId: razorpay_payment_id, signature: razorpay_signature,
        expectedRupees: onlineFee(v.doctor.fees),
      });
    } catch (e) {
      if (e.refundable) {
        const refundId = await tryRefund(razorpay_payment_id, { patient: req.user._id, doctor: v.doctor._id, reason: "other", note: e.message });
        return res.status(400).json({ message: `${e.message}. ${refundId ? "Your payment will be refunded." : `Contact support (Payment ID: ${razorpay_payment_id}).`}` });
      }
      return res.status(e.status || 500).json({ message: e.message });
    }

    // 3. Save (unique index race condition se bachata hai)
    try {
      const appt = await Appointment.create({
        patient: req.user._id,
        doctor: v.doctor._id,
        date: S.toDbDate(date),
        timeSlot,
        reason: reason ? String(reason).slice(0, 500) : undefined,
        status: "confirmed",
        bookingType: "scheduled",
        paymentStatus: "paid",
        paymentMethod: "online",
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        amountPaid: onlineFee(v.doctor.fees),
        forMember: v.who.snapshot,
      });
      notifyBooking(appt);
      return res.status(201).json(appt);
    } catch (e) {
      if (e.code === 11000) {
        const refundId = await tryRefund(razorpay_payment_id, { patient: req.user._id, doctor: doctorId, reason: "slot_unavailable" });
        return res.status(409).json({
          message: `This slot was just booked by someone else. ${refundId ? "Your payment will be refunded." : `Contact support (Payment ID: ${razorpay_payment_id}).`}`,
        });
      }
      throw e;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Booking failed. Contact support if money was deducted." });
  }
};

// ---------- POST /scheduled/book-pay-at-hospital  (abhi slot, poori fees hospital counter par) ----------
exports.bookPayAtHospital = async (req, res) => {
  try {
    const { doctorId, date, timeSlot, reason, familyMemberId } = req.body || {};
    const blocked = await require("./queueBookingController").payLaterBlocked(req.user._id);
    if (blocked) return res.status(409).json({ message: blocked });

    const v = await validateBooking({ patientId: req.user._id, doctorId, date, timeSlot, memberId: familyMemberId });
    if (v.message) return res.status(v.status).json({ message: v.message });
    try {
      const appt = await Appointment.create({
        patient: req.user._id,
        doctor: v.doctor._id,
        date: S.toDbDate(date),
        timeSlot,
        reason: reason ? String(reason).slice(0, 500) : undefined,
        status: "confirmed",
        bookingType: "scheduled",
        paymentStatus: "unpaid",
        paymentMethod: "cash",
        amountPaid: 0,
        forMember: v.who.snapshot,
      });
      notifyBooking(appt);
      return res.status(201).json({ ...appt.toObject(), amountDue: v.doctor.fees || 0 });
    } catch (e) {
      if (e.code === 11000) return res.status(409).json({ message: "This slot was just booked by someone else. Please pick another." });
      throw e;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Booking failed. Please try again." });
  }
};
