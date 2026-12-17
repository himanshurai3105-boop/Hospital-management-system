const mongoose = require("mongoose");

// Health check-up package, jaise "Full Body Checkup" (admin banata hai, website par bikta hai)
const healthPackageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    summary: { type: String, trim: true, maxlength: 200 }, // ek line: kiske liye hai
    tests: [{ type: String, trim: true, maxlength: 120 }], // shamil jaanchein
    price: { type: Number, required: true, min: 1, max: 200000 },
    mrp: { type: Number, min: 0, max: 500000 }, // alag-alag karane par kitna lagta (kata hua dikhta hai)
    forGender: { type: String, enum: ["any", "male", "female"], default: "any" },
    ageText: { type: String, trim: true, maxlength: 40 }, // "40 saal se upar" jaisa
    preparation: { type: String, trim: true, maxlength: 300 }, // "10–12 ghante khali pet"
    reportTime: { type: String, trim: true, maxlength: 60 }, // "24 ghante mein report"
    popular: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("HealthPackage", healthPackageSchema);
