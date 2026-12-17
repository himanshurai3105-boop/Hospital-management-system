const mongoose = require("mongoose");

// Hospital ki location aur kitni doori tak haazri lag sakti hai (ek hi record)
const attendanceSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "main", unique: true },
    lat: { type: Number },
    lng: { type: Number },
    radius: { type: Number, default: 100, min: 20, max: 1000 }, // metre
    // Phone ki location isse kam sahi ho (jaise ±300 m) to haazri nahi
    maxAccuracy: { type: Number, default: 100, min: 20, max: 500 },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AttendanceSettings", attendanceSettingsSchema);
