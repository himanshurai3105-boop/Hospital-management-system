const mongoose = require("mongoose");

const ObjectId = mongoose.Schema.Types.ObjectId;

// Check-in / check-out ke waqt phone ki location (jaanch ke liye rakhte hain)
const punchSchema = new mongoose.Schema(
  {
    at: { type: Date, required: true },
    lat: Number,
    lng: Number,
    accuracy: Number, // phone ne kitne metre tak sahi bataya
    distance: Number, // hospital se kitne metre door
  },
  { _id: false }
);

const attendanceSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: "User", required: true },
    role: { type: String, required: true }, // us din ka snapshot
    date: { type: String, required: true }, // check-in ka din, YYYY-MM-DD (IST)
    checkIn: { type: punchSchema, required: true },
    checkOut: { type: punchSchema },
    // Admin ne haath se lagayi (GPS na chale tab)
    manual: { type: Boolean, default: false },
    markedBy: { type: ObjectId, ref: "User" },
    note: { type: String, maxlength: 200 },
  },
  { timestamps: true }
);

attendanceSchema.index({ user: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1 });

module.exports = mongoose.model("Attendance", attendanceSchema);
