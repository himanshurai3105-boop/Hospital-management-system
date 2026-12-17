const mongoose = require("mongoose");

const ObjectId = mongoose.Schema.Types.ObjectId;

// Patient ki health check-up booking (online payment ke baad hi banti hai)
const packageBookingSchema = new mongoose.Schema(
  {
    patient: { type: ObjectId, ref: "User", required: true },
    // Ghar ke kisi member ke liye ho to (Family feature)
    forMember: {
      type: new mongoose.Schema(
        { member: { type: ObjectId, ref: "FamilyMember" }, name: String, relation: String, age: Number, gender: String },
        { _id: false }
      ),
      default: undefined,
    },
    // "package" = health check-up package, "tests" = patient ne khud chune lab tests
    kind: { type: String, enum: ["package", "tests"], default: "package" },
    package: { type: ObjectId, ref: "HealthPackage", required: function () { return this.kind !== "tests"; } },
    labTests: {
      type: [new mongoose.Schema({ test: { type: ObjectId, ref: "LabTest" }, name: String, price: Number }, { _id: false })],
      default: undefined,
    },
    // Booking ke waqt ka naam/daam/jaanchein (admin baad mein package badle to bhi ye sahi rahe)
    snapshot: {
      name: String,
      tests: [String],
      preparation: String,
      reportTime: String,
    },
    date: { type: String, required: true }, // "YYYY-MM-DD" (IST)
    slot: { type: String, required: true }, // "07:00" (1 ghante ka slot)
    amountPaid: { type: Number, required: true },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    status: {
      type: String,
      enum: ["booked", "sample_collected", "completed", "cancelled", "no_show"],
      default: "booked",
    },
    staffNote: { type: String, maxlength: 300 },
    cancelledAt: Date,
    refundAmount: { type: Number, default: 0 },
    refundId: String,
    handledBy: { type: ObjectId, ref: "User" },
  },
  { timestamps: true }
);

packageBookingSchema.index({ date: 1, slot: 1, status: 1 });
packageBookingSchema.index({ patient: 1, createdAt: -1 });
packageBookingSchema.index({ razorpayPaymentId: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("PackageBooking", packageBookingSchema);
