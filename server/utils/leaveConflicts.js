const Appointment = require("../models/Appointment");
const Leave = require("../models/Leave");
const S = require("./slotTime");
const { issueRefund } = require("./refunds");
const { sendMailSafe, layout, escHtml } = require("./mailer");
const { describe } = require("./leaveUtil");
const { notify, fmtDate } = require("./notify");

const ACTIVE = ["confirmed", "pending", "waiting"];
const activeFilter = (doctorId, from, to) => ({
  doctor: doctorId,
  status: { $in: ACTIVE },
  date: { $gte: S.dayRange(from).start, $lt: S.dayRange(to).end },
});

const countAffected = (doctorId, from, to) => Appointment.countDocuments(activeFilter(doctorId, from, to));

// Leave ke dinon ki saari active booking cancel + poora refund (queue aur special dono)
const cancelBookingsForLeave = async (doctor, from, to) => {
  const doctorId = doctor._id || doctor;
  const list = await Appointment.find(activeFilter(doctorId, from, to)).populate("patient", "name email");
  let refunded = 0;
  let pending = 0;

  for (const a of list) {
    a.status = "cancelled";
    a.cancelReason = `Doctor on leave (${describe({ from, to })})`;

    if (a.paymentStatus === "paid" && a.razorpayPaymentId) {
      const r = await issueRefund({
        paymentId: a.razorpayPaymentId,
        reason: "doctor_leave",
        note: a.cancelReason,
        patient: a.patient?._id,
        doctor: doctorId,
        appointment: a._id,
        originalAmount: a.amountPaid,
      });
      a.paymentStatus = r.ok ? "refunded" : "refund_pending";
      if (r.ok) {
        a.razorpayRefundId = r.refundId;
        if (r.record?.amount != null) a.refundAmount = r.record.amount;
        refunded += 1;
      } else {
        pending += 1;
      }
    }
    await a.save();

    // WhatsApp bhi (email neeche alag se jaata hai)
    if (a.patient?._id) {
      notify(a.patient._id, "appointment_cancelled", {
        doctor: "your doctor",
        date: fmtDate(a.date),
        refund: `Doctor is on leave. ${a.paymentStatus === "refund_pending" ? "Your full refund is being processed." : "A full refund has been initiated."}`,
      }, { emailFallback: false });
    }

    if (a.patient?.email) {
      sendMailSafe({
        to: a.patient.email,
        subject: "Your appointment was cancelled",
        html: layout(
          "Appointment cancelled",
          `<p>Hello ${escHtml(a.patient.name)},</p><p>Your appointment on <strong>${escHtml(
            a.date.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata" })
          )}</strong> was cancelled because the doctor is on leave (${escHtml(describe({ from, to }))}).</p><p>A <strong>full refund</strong> has been initiated to your original payment method${
            a.paymentStatus === "refund_pending" ? " (it is being processed by the hospital)" : ""
          }. You can book another doctor or date anytime.</p>`
        ),
      });
    }
  }
  return { cancelled: list.length, refunded, pending };
};

// Carry-over ya koi aur wajah se leave ke din par aayi booking ko dobara saaf karta hai (rollover job chalata hai)
const sweepLeaveConflicts = async () => {
  const today = S.getTodayStr();
  const tomorrow = S.addDays(today, 1);
  const leaves = await Leave.find({ status: "approved", role: "doctor", from: { $lte: tomorrow }, to: { $gte: today } }).lean();
  for (const lv of leaves) {
    await cancelBookingsForLeave(lv.user, lv.from > today ? lv.from : today, lv.to);
  }
};

module.exports = { countAffected, cancelBookingsForLeave, sweepLeaveConflicts };