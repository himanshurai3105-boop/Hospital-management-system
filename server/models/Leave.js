const mongoose = require("mongoose");

const ObjectId = mongoose.Schema.Types.ObjectId;

const leaveSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: "User", required: true },
    role: { type: String, required: true },   // apply ke waqt ka snapshot
    staffType: { type: String },
    from: { type: String, required: true },   // YYYY-MM-DD (IST), dono din shamil
    to: { type: String, required: true },
    days: { type: Number, required: true },
    type: { type: String, enum: ["casual", "sick", "emergency", "other"], default: "casual" },
    reason: { type: String, required: true, maxlength: 500 },
    status: { type: String, enum: ["pending", "approved", "rejected", "cancelled"], default: "pending" },
    reviewedBy: { type: ObjectId, ref: "User" },
    reviewedAt: { type: Date },
    adminNote: { type: String, maxlength: 300 },
    cancelledBookings: { type: Number, default: 0 },
  },
  { timestamps: true }
);

leaveSchema.index({ user: 1, from: -1 });
leaveSchema.index({ status: 1, from: 1 });

module.exports = mongoose.model("Leave", leaveSchema);