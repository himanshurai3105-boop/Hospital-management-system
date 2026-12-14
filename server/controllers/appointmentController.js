const Appointment = require("../models/Appointment");
const User = require("../models/User");
const ShiftSettings = require("../models/ShiftSettings");
const { getSessions, getNextSlot, isWithinBookingWindow, getCurrentShiftPeriod, generateAllSlots } = require("../utils/scheduleHelper");

// @route POST /api/appointments
// @desc  Patient books an appointment
exports.bookAppointment = async (req, res) => {
  try {
    if (req.user.role !== "patient") {
      return res.status(403).json({ message: "Only patients can book appointments" });
    }

    const { doctorId, date, timeSlot, reason } = req.body;

    const doctor = await User.findOne({ _id: doctorId, role: "doctor" });
    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    const appointment = await Appointment.create({
      patient: req.user._id,
      doctor: doctorId,
      date,
      timeSlot,
      reason,
    });

    res.status(201).json(appointment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route GET /api/appointments/my
// @desc  Patient views their own appointment history
exports.getMyAppointments = async (req, res) => {
  try {
    const appointments = await Appointment.find({ patient: req.user._id })
      .populate("doctor", "name specialization fees")
      .sort({ date: -1 });

    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route GET /api/appointments/doctor/today
// @desc  Doctor views today's appointments
//        Queue doctor: abhi wali queue (night shift mein raat 12 ke baad bhi pichli date ki queue),
//        token number ke order mein. Scheduled doctor: aaj ke slots, time ke order mein.
exports.getTodayAppointments = async (req, res) => {
  try {
    const S = require("../utils/slotTime");
    const Q = require("../utils/queueShift");

    const today = S.getTodayStr();
    const { start, end } = S.dayRange(today);
    let filter = { doctor: req.user._id, date: { $gte: start, $lt: end } };

    if (req.user.bookingType === "queue") {
      const settings = await Q.loadSettings();
      const qd = Q.queueDateFor(settings, req.user);
      filter = {
        doctor: req.user._id,
        $or: [
          { bookingType: "queue", queueDate: qd },
          { queueDate: { $exists: false }, date: { $gte: start, $lt: end } }, // purane records
        ],
      };
    }

    const appointments = await Appointment.find(filter)
      .populate("patient", "name email phone age gender")
      .lean();

    // Queue: carried-over pehle, phir token. Scheduled: slot ke time se. ("Token #10" string sort mein #2 se pehle aata tha)
    const key = (a) =>
      a.seq != null
        ? `${a.priorityDate || ""}|${String(a.seq).padStart(6, "0")}`
        : `|${String(S.parseStartMinutes(a.timeSlot) ?? 9999).padStart(6, "0")}`;
    appointments.sort((a, b) => key(a).localeCompare(key(b)));

    res.json(appointments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load appointments" });
  }
};

// @route PUT /api/appointments/:id/status
// @desc  Doctor: confirmed appointment ko completed ya cancelled karta hai.
//        Doctor cancel kare to online payment ka poora refund.
exports.updateAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["completed", "cancelled"].includes(status)) {
      return res.status(400).json({ message: "Status can only be changed to completed or cancelled" });
    }

    const appointment = await Appointment.findOne({ _id: req.params.id, doctor: req.user._id });
    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }
    if (appointment.status !== "confirmed") {
      return res.status(400).json({ message: `This appointment is already ${appointment.status}` });
    }

    appointment.status = status;
    let note = "";

    if (status === "cancelled") {
      appointment.cancelReason = "Cancelled by doctor";
      if (appointment.paymentStatus === "paid" && appointment.paymentMethod === "online" && appointment.razorpayPaymentId) {
        const { issueRefund } = require("../utils/refunds");
        const r = await issueRefund({
          paymentId: appointment.razorpayPaymentId,
          reason: "other",
          note: "Cancelled by doctor",
          patient: appointment.patient,
          doctor: appointment.doctor,
          appointment: appointment._id,
          originalAmount: appointment.amountPaid,
        });
        appointment.paymentStatus = r.ok ? "refunded" : "refund_pending";
        if (r.ok) {
          appointment.razorpayRefundId = r.refundId;
          if (r.record?.amount != null) appointment.refundAmount = r.record.amount;
        }
        note = r.ok ? " Full refund issued to the patient." : " Refund failed, admin can retry it from Refunds.";
      } else if (appointment.paymentStatus === "paid" && appointment.paymentMethod === "cash") {
        note = " This was a cash payment, please ask reception to return the fee.";
      }
    }
    await appointment.save();

    const { notifyCancelled } = require("../utils/notify");
    if (status === "cancelled") {
      notifyCancelled(
        appointment,
        appointment.paymentStatus === "refunded" ? "A full refund has been initiated." :
          appointment.paymentStatus === "refund_pending" ? "Your refund is being processed." : ""
      );
    }
    // Queue aage badhi: agle patients ko "baari aane wali hai" message
    if (appointment.bookingType === "queue" && appointment.queueDate) {
      require("./queueBookingController").notifyUpcoming(appointment.doctor, appointment.queueDate);
    }

    res.json({ ...appointment.toObject(), message: `Appointment ${status}.${note}` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not update status" });
  }
};

// @route GET /api/appointments
// @desc  Admin views all appointments
exports.getAllAppointments = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Only admin can access this" });
    }

    const appointments = await Appointment.find()
      .populate("patient", "name email phone")
      .populate("doctor", "name specialization")
      .sort({ date: -1 });

    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route GET /api/appointments/:id/queue
// @desc  Patient - get queue position & estimated wait time for their appointment
exports.getQueueStatus = async (req, res) => {
  try {
    const appointment = await Appointment.findOne({ _id: req.params.id, patient: req.user._id }).populate(
      "doctor",
      "name avgConsultationTime"
    );
    if (!appointment || !appointment.doctor) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    if (!["confirmed", "waiting"].includes(appointment.status)) {
  return res.json({
    status: appointment.status,
    message:
      appointment.status === "pending"
        ? "Your payment is being processed."
        : `This appointment is already ${appointment.status}.`,
  });
}

    // Same doctor, same date, still waiting, sorted by time slot
    const startOfDay = new Date(appointment.date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(appointment.date);
    endOfDay.setHours(23, 59, 59, 999);

   const queue = await Appointment.find({
    doctor: appointment.doctor._id,
    date: { $gte: startOfDay, $lte: endOfDay },
    status: { $in: ["confirmed", "waiting"] },
  }).sort({ timeSlot: 1, createdAt: 1 });

    const position = queue.findIndex((a) => a._id.toString() === appointment._id.toString());
    const tokenNumber = position + 1;
    const patientsAhead = position;
    const avgTime = appointment.doctor.avgConsultationTime || 15;
    const estimatedWaitMinutes = patientsAhead * avgTime;

    res.json({
      tokenNumber,
      patientsAhead,
      estimatedWaitMinutes,
      doctorName: appointment.doctor.name,
      timeSlot: appointment.timeSlot,
      status: appointment.status,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route POST /api/appointments/book-with-payment
// @desc  Patient - verify payment first, then create the appointment (payment-first flow)
// @route POST /api/appointments/book-with-payment
// @route POST /api/appointments/book-with-payment
    exports.bookAppointmentWithPayment = async (req, res) => {
      try {
        const crypto = require("crypto");
        const { doctorId, reason, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

        const doctor = await User.findOne({ _id: doctorId, role: "doctor" });
        if (!doctor) return res.status(404).json({ message: "Doctor not found" });

        const settings = await ShiftSettings.getSettings();

        if (!isWithinBookingWindow(settings, doctor.shiftType)) {
          return res.status(400).json({ message: `Booking is currently closed for ${doctor.shiftType} shift doctors.` });
        }

        const sign = razorpay_order_id + "|" + razorpay_payment_id;
        const expectedSign = crypto
          .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
          .update(sign)
          .digest("hex");

        if (expectedSign !== razorpay_signature) {
          return res.status(400).json({ message: "Invalid payment signature. Appointment not created." });
        }

        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);

        // Count how many are already actively counted (confirmed + waiting) for slot-time calc
        const bookedCount = await Appointment.countDocuments({
          doctor: doctor._id,
          date: { $gte: startOfDay, $lte: endOfDay },
          status: { $in: ["confirmed", "waiting"] },
        });

        const sessions = getSessions(settings, doctor.shiftType);
        const slot = getNextSlot(sessions, doctor.avgConsultationTime || 15, bookedCount);
        if (!slot) {
          return res.status(400).json({ message: "Doctor got fully booked just now. Payment will be refunded shortly." });
        }

        // Decide confirmed vs waiting based on the 30-slot cap (per doctor, per day)
        const confirmedCount = await Appointment.countDocuments({
          doctor: doctor._id,
          date: { $gte: startOfDay, $lte: endOfDay },
          status: "confirmed",
        });
        const finalStatus = confirmedCount < 30 ? "confirmed" : "waiting";

        const appointment = await Appointment.create({
          patient: req.user._id,
          doctor: doctorId,
          date: new Date(),
          timeSlot: slot.timeSlot,
          reason,
          status: finalStatus,
          paymentStatus: "paid",
          razorpayOrderId: razorpay_order_id,
          razorpayPaymentId: razorpay_payment_id,
        });

    res.status(201).json(appointment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// @route GET /api/appointments/availability/:doctorId
// @desc  Patient - check if booking is open, and get the slot/token they'd be assigned
exports.checkAvailability = async (req, res) => {
  try {
    const ShiftSettings = require("../models/ShiftSettings");
    const { getSessions, getNextSlot, isWithinBookingWindow } = require("../utils/scheduleHelper");
    const User = require("../models/User");

    const doctor = await User.findOne({ _id: req.params.doctorId, role: "doctor" });
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });

    const settings = await ShiftSettings.getSettings();

    if (!isWithinBookingWindow(settings, doctor.shiftType)) {
      return res.status(400).json({ message: `Booking is currently closed for ${doctor.shiftType} shift doctors.` });
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const bookedCount = await Appointment.countDocuments({
      doctor: doctor._id,
      date: { $gte: startOfDay, $lte: endOfDay },
      status: { $in: ["pending", "confirmed"] },
    });

    const sessions = getSessions(settings, doctor.shiftType);
    const slot = getNextSlot(sessions, doctor.avgConsultationTime || 15, bookedCount);
    if (!slot) {
      return res.status(400).json({ message: "Doctor is fully booked for today." });
    }

    res.json({ tokenNumber: bookedCount + 1, timeSlot: slot.timeSlot, session: slot.session });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route GET /api/appointments/scheduled/availability/:doctorId?date=YYYY-MM-DD
// @desc  Patient - see available time slots for a scheduled-type doctor on a specific date
exports.getScheduledAvailability = async (req, res) => {
  try {
    const { generateAllSlots } = require("../utils/scheduleHelper");
    const doctor = await User.findOne({ _id: req.params.doctorId, role: "doctor" });
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });
    if (doctor.bookingType !== "scheduled") {
      return res.status(400).json({ message: "This doctor does not use calendar-based booking." });
    }

    const { date } = req.query;
    if (!date) return res.status(400).json({ message: "Date is required" });

    const requestedDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 15);

    if (requestedDate < today || requestedDate > maxDate) {
      return res.status(400).json({ message: "Date must be within the next 15 days." });
    }

    const settings = await ShiftSettings.getSettings();
    const allSlots = generateAllSlots(settings.daySessions, doctor.avgConsultationTime || 15);

    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const bookedAppointments = await Appointment.find({
      doctor: doctor._id,
      date: { $gte: startOfDay, $lte: endOfDay },
      status: { $in: ["pending", "confirmed"] },
    }).select("timeSlot");

    const bookedSlots = new Set(bookedAppointments.map((a) => a.timeSlot));

    const slotsWithStatus = allSlots.map((slot) => ({
      timeSlot: slot,
      available: !bookedSlots.has(slot),
    }));

    const hasAnyAvailable = slotsWithStatus.some((s) => s.available);

    res.json({ slots: slotsWithStatus, hasAnyAvailable });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route GET /api/appointments/scheduled/overview/:doctorId
// @desc  Patient - quick overview of next 15 days showing which have availability (for calendar highlighting)
exports.getScheduledOverview = async (req, res) => {
  try {
    const { generateAllSlots } = require("../utils/scheduleHelper");
    const doctor = await User.findOne({ _id: req.params.doctorId, role: "doctor" });
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });

    const settings = await ShiftSettings.getSettings();
    const allSlots = generateAllSlots(settings.daySessions, doctor.avgConsultationTime || 15);
    const totalSlotsPerDay = allSlots.length;

    const overview = [];
    for (let i = 0; i < 15; i++) {
      const day = new Date();
      day.setDate(day.getDate() + i);
      const startOfDay = new Date(day);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(day);
      endOfDay.setHours(23, 59, 59, 999);

      const bookedCount = await Appointment.countDocuments({
        doctor: doctor._id,
        date: { $gte: startOfDay, $lte: endOfDay },
        status: { $in: ["pending", "confirmed"] },
      });

      overview.push({
        date: startOfDay.toISOString().split("T")[0],
        availableSlots: Math.max(0, totalSlotsPerDay - bookedCount),
        totalSlots: totalSlotsPerDay,
      });
    }

    res.json(overview);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route POST /api/appointments/scheduled/book-with-payment
// @desc  Patient - book a specific date+time slot with a scheduled-type doctor
exports.bookScheduledWithPayment = async (req, res) => {
  try {
    const crypto = require("crypto");
    const { doctorId, date, timeSlot, reason, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const doctor = await User.findOne({ _id: doctorId, role: "doctor" });
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });
    if (doctor.bookingType !== "scheduled") {
      return res.status(400).json({ message: "This doctor does not use calendar-based booking." });
    }

    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSign = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(sign)
      .digest("hex");

    if (expectedSign !== razorpay_signature) {
      return res.status(400).json({ message: "Invalid payment signature. Appointment not created." });
    }

    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    // Re-check the slot is still free (prevents double-booking / race condition)
    const clash = await Appointment.findOne({
      doctor: doctor._id,
      date: { $gte: startOfDay, $lte: endOfDay },
      timeSlot,
      status: { $in: ["pending", "confirmed"] },
    });

    if (clash) {
      return res.status(400).json({ message: "This slot was just booked by someone else. Payment will be refunded shortly." });
    }

    const appointment = await Appointment.create({
      patient: req.user._id,
      doctor: doctorId,
      date: startOfDay,
      timeSlot,
      reason,
      status: "confirmed", // scheduled bookings are always directly confirmed (slot-based, no queue)
      paymentStatus: "paid",
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
    });

    res.status(201).json(appointment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};