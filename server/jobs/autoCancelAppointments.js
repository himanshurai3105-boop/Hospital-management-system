const cron = require("node-cron");
const Appointment = require("../models/Appointment");
const S = require("../utils/slotTime");
const { issueRefund } = require("../utils/refunds");
const { notifyCancelled } = require("../utils/notify");

const MAX_CARRY_DAYS = 3; // queue booking itne din se zyada carry nahi hogi

const cancelAndRefund = async (appt, reason, refundReason) => {
  appt.status = "cancelled";
  appt.cancelReason = reason;

  if (appt.paymentStatus === "paid" && appt.razorpayPaymentId) {
    const r = await issueRefund({
      paymentId: appt.razorpayPaymentId,
      reason: refundReason,
      note: reason,
      patient: appt.patient,
      doctor: appt.doctor,
      appointment: appt._id,
      originalAmount: appt.amountPaid,
    });
    appt.paymentStatus = r.ok ? "refunded" : "refund_pending";
    if (r.ok) {
      appt.razorpayRefundId = r.refundId;
      if (r.record?.amount != null) appt.refundAmount = r.record.amount;
      console.log(`✅ Refunded appointment ${appt._id} (${r.refundId})`);
    }
  }
  await appt.save();
  notifyCancelled(
    appt,
    `${reason}. ${appt.paymentStatus === "refunded" ? "A full refund has been initiated." : appt.paymentStatus === "refund_pending" ? "Your refund is being processed." : ""}`
  );
};

const autoCancelUnattendedAppointments = async () => {
  try {
    const today = S.getTodayStr();
    const startOfToday = S.dayRange(today).start; // IST midnight

    // 1. Special (calendar) aur purani bookings: date nikal gayi, doctor ne nahi dekha
    const overdue = await Appointment.find({
      $or: [{ bookingType: { $ne: "queue" } }, { queueDate: { $exists: false } }],
      date: { $lt: startOfToday },
      status: { $in: ["pending", "confirmed"] },
    });
    for (const appt of overdue) {
      await cancelAndRefund(appt, "Doctor did not attend the appointment on the scheduled date", "doctor_absent");
    }

    // 2. Naye queue bookings jo MAX_CARRY_DAYS se zyada din se carry ho rahi hain
    const oldestAllowed = S.addDays(today, -MAX_CARRY_DAYS);
    const stale = await Appointment.find({
      bookingType: "queue",
      queueDate: { $exists: true },
      status: "confirmed",
      priorityDate: { $lt: oldestAllowed },
    });
    for (const appt of stale) {
      await cancelAndRefund(appt, `Not seen within ${MAX_CARRY_DAYS} days, cancelled with full refund`, "stale_booking");
    }

    // 3. Reception par online payment shuru hua par pura nahi hua (2 ghante se purana)
    const abandoned = await Appointment.updateMany(
      { status: "pending", paymentStatus: "unpaid", createdAt: { $lt: new Date(Date.now() - 2 * 60 * 60 * 1000) } },
      { $set: { status: "cancelled", cancelReason: "Online payment not completed" } }
    );

    const total = overdue.length + stale.length + (abandoned.modifiedCount || 0);
    if (total > 0) console.log(`🔄 Auto-cancelled ${total} unattended appointment(s).`);
  } catch (error) {
    console.error("Error in autoCancelUnattendedAppointments job:", error.message);
  }
};

const startAutoCancelJob = () => {
  cron.schedule("0 * * * *", () => {
    console.log("Running auto-cancel job for unattended appointments...");
    autoCancelUnattendedAppointments();
  });
  console.log("✅ Auto-cancel appointment job scheduled (runs every hour).");
};

module.exports = { startAutoCancelJob, autoCancelUnattendedAppointments };