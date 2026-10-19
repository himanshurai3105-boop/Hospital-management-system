const Razorpay = require("razorpay");
const Refund = require("../models/Refund");
const Appointment = require("../models/Appointment");

const razorpay = () =>
  new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });

const callRefund = (paymentId, amount) => {
  const opts = { speed: "normal" };
  if (amount != null) opts.amount = Math.round(amount * 100); // paise
  return razorpay().payments.refund(paymentId, opts);
};
const errText = (e) => String(e?.error?.description || e?.message || e).slice(0, 300);

// amount na do to poora refund
const issueRefund = async ({ paymentId, amount, reason = "other", note, patient, doctor, appointment, originalAmount }) => {
  let ok = false;
  let refundId = null;
  let err;
  let finalAmount = amount;
  try {
    const r = await callRefund(paymentId, amount);
    ok = true;
    refundId = r.id;
    if (finalAmount == null && typeof r.amount === "number") finalAmount = r.amount / 100;
  } catch (e) {
    err = errText(e);
    console.error("Refund failed:", err);
  }

  let record = null;
  try {
    record = await Refund.create({
      patient, doctor, appointment, paymentId, reason,
      note: note ? String(note).slice(0, 300) : undefined,
      amount: finalAmount ?? originalAmount,
      originalAmount,
      status: ok ? "processed" : "failed",
      razorpayRefundId: refundId || undefined,
      error: err,
    });
  } catch (e) {
    console.error("Refund ledger write failed:", e.message);
  }
  return { ok, refundId, record: record || { amount: finalAmount } };
};

// Admin "retry" ke liye
const retryRefund = async (record) => {
  try {
    const r = await callRefund(record.paymentId, record.amount);
    record.status = "processed";
    record.razorpayRefundId = r.id;
    record.error = undefined;
    await record.save();
    if (record.appointment) {
      await Appointment.updateOne(
        { _id: record.appointment },
        { $set: { paymentStatus: "refunded", razorpayRefundId: r.id } }
      );
    }
    return { ok: true };
  } catch (e) {
    record.error = errText(e);
    await record.save();
    return { ok: false, error: record.error };
  }
};

module.exports = { issueRefund, retryRefund };