const mongoose = require("mongoose");

const ObjectId = mongoose.Schema.Types.ObjectId;
const REASONS = [
  "patient_cancel", "carried_over_cancel", "doctor_leave", "doctor_absent",
  "stale_booking", "doctor_switch_diff", "slot_unavailable", "other",
];

const refundSchema = new mongoose.Schema(
  {
    patient: { type: ObjectId, ref: "User" },
    doctor: { type: ObjectId, ref: "User" },
    appointment: { type: ObjectId, ref: "Appointment" },
    paymentId: { type: String, required: true },
    amount: { type: Number },
    originalAmount: { type: Number },
    reason: { type: String, enum: REASONS, default: "other" },
    note: { type: String, maxlength: 300 },
    status: { type: String, enum: ["processed", "failed"], required: true },
    razorpayRefundId: { type: String },
    error: { type: String },
  },
  { timestamps: true }
);

refundSchema.index({ patient: 1, createdAt: -1 });
refundSchema.index({ status: 1, createdAt: -1 });
refundSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Refund", refundSchema);