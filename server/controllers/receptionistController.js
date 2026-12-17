const User = require("../models/User");
const Appointment = require("../models/Appointment");
const mongoose = require("mongoose");
const S = require("../utils/slotTime");
const Q = require("../controllers/queueBookingController");
const { DAILY_MAX } = require("../utils/queueShift");
const { leaveOn } = require("../utils/leaveUtil");
const { verifyPayment } = require("../utils/payments");
const { issueRefund } = require("../utils/refunds");
const { notifyBooking } = require("../utils/notify");

// @route GET /api/receptionist/patients/search?q=
// @desc  Receptionist - search existing patients by name/hospitalId/phone
exports.searchPatients = async (req, res) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 50) : "";
    if (!q) return res.json([]);
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

    const patients = await User.find({
      role: "patient",
      $or: [
        { name: rx },
        { hospitalId: rx },
        { phone: rx },
      ],
    }).select("-password").limit(10);

    res.json(patients);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route POST /api/receptionist/patients/register
// @desc  Receptionist - register a new walk-in patient
exports.registerWalkInPatient = async (req, res) => {
  try {
    const { name, email, phone, age, gender, address, password } = req.body;

    const existing = await User.findOne({ email: typeof email === "string" ? email.trim().toLowerCase() : "" });
    if (existing) return res.status(400).json({ message: "A patient with this email already exists" });

    const patient = await User.create({
      name,
      email,
      password: password || "Patient@123", // default password for walk-ins, patient can change later
      phone,
      age,
      gender,
      address,
      role: "patient",
    });

    res.status(201).json({
      _id: patient._id,
      hospitalId: patient.hospitalId,
      name: patient.name,
      email: patient.email,
      phone: patient.phone,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route GET /api/receptionist/doctors
// @desc  Receptionist - list all active doctors (for booking)
exports.getDoctorsForBooking = async (req, res) => {
  try {
    const doctors = await User.find({ role: "doctor", isActive: true }).select("-password -baseSalary");
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route POST /api/receptionist/appointments/book
// @desc  Receptionist - patient ke liye queue (daily) booking. Wahi queue jo patient app use karta hai,
//        taaki token number, 100/din limit, leave aur "ek din ek appointment" sab ek jaisa rahe.
exports.bookAppointmentForPatient = async (req, res) => {
  try {
    const { patientId, doctorId, reason, paymentMethod } = req.body; // paymentMethod: "cash" or "online"
    if (!["cash", "online"].includes(paymentMethod)) {
      return res.status(400).json({ message: "Select cash or online payment" });
    }
    if (!mongoose.isValidObjectId(patientId) || !mongoose.isValidObjectId(doctorId)) {
      return res.status(400).json({ message: "Select a patient and a doctor" });
    }

    const patient = await User.findOne({ _id: patientId, role: "patient", isActive: { $ne: false } });
    if (!patient) return res.status(404).json({ message: "Patient not found" });

    const doctor = await User.findOne({ _id: doctorId, role: "doctor" }).select("bookingType");
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });
    if (doctor.bookingType === "scheduled") {
      return res.status(400).json({ message: "This doctor uses calendar booking. The patient can book a slot from the app." });
    }

    // Isi patient ki pichli adhuri online booking (payment nahi hui) hata do
    await Appointment.updateMany(
      { patient: patient._id, status: "pending", paymentStatus: "unpaid" },
      { $set: { status: "cancelled", cancelReason: "Online payment not completed" } }
    );

    const v = await Q.validateQueueBooking(patient._id, doctorId);
    if (v.message) return res.status(v.status).json({ message: v.message });

    const base = {
      patient: patient._id,
      doctor: v.doctor._id,
      date: S.toDbDate(v.queueDate),
      reason: reason ? String(reason).slice(0, 500) : undefined,
      bookingType: "queue",
      queueDate: v.queueDate,
      priorityDate: v.queueDate,
      amountPaid: v.doctor.fees || 0,
    };

    if (paymentMethod === "cash") {
      // Cash abhi counter par mila, seedha queue mein
      const seq = await Q.nextSeq(v.doctor._id, v.queueDate);
      const appointment = await Appointment.create({
        ...base, seq, timeSlot: `Token #${seq}`, status: "confirmed", paymentStatus: "paid", paymentMethod: "cash",
      });
      if ((await Q.countFor(v.doctor._id, v.queueDate)) > DAILY_MAX) {
        await Appointment.deleteOne({ _id: appointment._id });
        return res.status(409).json({ message: "Doctor just got fully booked. Please return the cash or choose another doctor." });
      }
      notifyBooking(appointment);
      Q.notifyUpcoming(v.doctor._id, v.queueDate);
      return res.status(201).json({ appointment, message: `Cash payment recorded. Token #${seq} booked.` });
    }

    // Online: payment hone tak "pending" (queue mein nahi ginti), token payment ke baad milta hai
    const appointment = await Appointment.create({
      ...base, timeSlot: "Awaiting payment", status: "pending", paymentStatus: "unpaid", paymentMethod: "online",
    });
    res.status(201).json({ appointment, message: "Appointment created. Complete online payment to confirm." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Booking failed" });
  }
};

// @route PUT /api/receptionist/appointments/:id/verify-online-payment
// @desc  Receptionist - pending appointment ka Razorpay payment verify karke queue mein daalo
exports.verifyReceptionistPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid appointment" });

    const appointment = await Appointment.findOne({ _id: req.params.id, status: "pending", paymentStatus: "unpaid" });
    if (!appointment) return res.status(404).json({ message: "Pending appointment not found (maybe already paid or cancelled)" });

    const doctor = await User.findById(appointment.doctor).select("fees");
    const fees = appointment.amountPaid ?? doctor?.fees ?? 0;

    try {
      await verifyPayment({
        orderId: razorpay_order_id, paymentId: razorpay_payment_id, signature: razorpay_signature, expectedRupees: fees,
      });
    } catch (e) {
      if (e.refundable) {
        const r = await issueRefund({ paymentId: razorpay_payment_id, reason: "other", note: e.message, patient: appointment.patient, doctor: appointment.doctor });
        return res.status(400).json({ message: `${e.message}. ${r.ok ? "The payment will be refunded." : `Contact admin (Payment ID: ${razorpay_payment_id}).`}` });
      }
      return res.status(e.status || 500).json({ message: e.message });
    }

    const refundAndCancel = async (msg) => {
      const r = await issueRefund({
        paymentId: razorpay_payment_id, reason: "slot_unavailable", note: msg,
        patient: appointment.patient, doctor: appointment.doctor, appointment: appointment._id, originalAmount: fees,
      });
      appointment.status = "cancelled";
      appointment.cancelReason = msg;
      appointment.paymentStatus = r.ok ? "refunded" : "refund_pending";
      appointment.razorpayOrderId = razorpay_order_id;
      appointment.razorpayPaymentId = razorpay_payment_id;
      if (r.ok) appointment.razorpayRefundId = r.refundId;
      await appointment.save();
      return res.status(409).json({ message: `${msg} ${r.ok ? "The payment will be refunded." : `Contact admin (Payment ID: ${razorpay_payment_id}).`}` });
    };

    // Payment ke beech queue bhar gayi / leave lag gayi?
    const qd = appointment.queueDate;
    if (!qd) return refundAndCancel("This booking is no longer valid.");
    if ((await Q.countFor(appointment.doctor, qd)) >= DAILY_MAX) return refundAndCancel("Doctor got fully booked meanwhile.");
    if (await leaveOn(appointment.doctor, qd)) return refundAndCancel("Doctor is on leave on this date.");

    const seq = await Q.nextSeq(appointment.doctor, qd);
    const updated = await Appointment.findOneAndUpdate(
      { _id: appointment._id, status: "pending", paymentStatus: "unpaid" },
      {
        $set: {
          status: "confirmed", paymentStatus: "paid", seq, timeSlot: `Token #${seq}`,
          razorpayOrderId: razorpay_order_id, razorpayPaymentId: razorpay_payment_id,
        },
      },
      { new: true }
    );
    if (!updated) return res.status(409).json({ message: "This appointment was already processed" });

    notifyBooking(updated);
    Q.notifyUpcoming(updated.doctor, qd);
    res.json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Payment verification failed. Contact admin if money was deducted." });
  }
};

// @route PUT /api/receptionist/appointments/:id/collect-cash
// @desc  Patient ne online booking ki thi "hospital par paisa dunga" wali: counter par poori fees li
exports.collectCash = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Appointment not found" });
    const a = await Appointment.findById(req.params.id).populate("doctor", "fees name");
    if (!a) return res.status(404).json({ message: "Appointment not found" });
    if (a.paymentStatus !== "unpaid" || a.paymentMethod !== "cash" || !["confirmed", "completed"].includes(a.status)) {
      return res.status(409).json({ message: "This visit has no fee to collect" });
    }
    const fee = a.doctor?.fees || 0;
    // Do log ek saath dabaayein to bhi ek hi baar paisa judta hai
    const saved = await Appointment.findOneAndUpdate(
      { _id: a._id, paymentStatus: "unpaid" },
      { $set: { paymentStatus: "paid", amountPaid: fee } },
      { new: true }
    );
    if (!saved) return res.status(409).json({ message: "Already marked as paid" });
    res.json({ message: `₹${fee} collected`, appointment: saved });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not update the payment" });
  }
};

// @route GET /api/receptionist/appointments/today
// @desc  Receptionist - view all of today's appointments across all doctors
exports.getTodayAllAppointments = async (req, res) => {
  try {
    // Server UTC me chalta hai; "aaj" hamesha India (IST) ke hisaab se
    const { start: startOfDay, end: dayEnd } = S.dayRange(S.getTodayStr());
    const endOfDay = new Date(dayEnd.getTime() - 1);

    const appointments = await Appointment.find({ date: { $gte: startOfDay, $lte: endOfDay } })
      .populate("patient", "name hospitalId phone")
      .populate("doctor", "name specialization fees")
      .sort({ timeSlot: 1 });

    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route POST /api/admin/receptionists
exports.addReceptionist = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: "User with this email already exists" });

    const receptionist = await User.create({ name, email, password, phone, role: "receptionist" });
    res.status(201).json({
      _id: receptionist._id,
      hospitalId: receptionist.hospitalId,
      name: receptionist.name,
      email: receptionist.email,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route GET /api/admin/receptionists
exports.getAllReceptionists = async (req, res) => {
  try {
    const receptionists = await User.find({ role: "receptionist" }).select("-password");
    res.json(receptionists);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route PUT /api/admin/receptionists/:id/toggle-status
exports.toggleReceptionistStatus = async (req, res) => {
  try {
    const receptionist = await User.findOne({ _id: req.params.id, role: "receptionist" });
    if (!receptionist) return res.status(404).json({ message: "Receptionist not found" });

    receptionist.isActive = !receptionist.isActive;
    await receptionist.save();
    res.json({ message: `Receptionist ${receptionist.isActive ? "reactivated" : "deactivated"}`, isActive: receptionist.isActive });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route DELETE /api/admin/receptionists/:id
exports.deleteReceptionist = async (req, res) => {
  try {
    const receptionist = await User.findOneAndDelete({ _id: req.params.id, role: "receptionist" });
    if (!receptionist) return res.status(404).json({ message: "Receptionist not found" });
    res.json({ message: "Receptionist removed" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};