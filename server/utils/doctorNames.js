// Website khud "Dr." jodti hai, isliye database mein naam bina "Dr." ke rehna chahiye.
// Warna "Dr. Dr. Yash Iyer" dikhta hai.
const stripDr = (name) => String(name || "").replace(/^\s*(dr\.\s*|dr\s+)+/i, "").trim();

// Server start par purane naamon ko ek baar saaf karta hai (jo pehle se "Dr." ke saath save hain)
const cleanDoctorNames = async () => {
  try {
    const User = require("../models/User");
    const docs = await User.find({ role: "doctor", name: /^\s*dr(\.|\s)/i }).select("name");
    for (const d of docs) {
      const clean = stripDr(d.name);
      if (clean && clean !== d.name) await User.updateOne({ _id: d._id }, { $set: { name: clean } });
    }
    if (docs.length) console.log(`🩺 Removed extra "Dr." from ${docs.length} doctor name(s)`);
  } catch (e) {
    console.error("Doctor name cleanup failed:", e.message);
  }
};

module.exports = { stripDr, cleanDoctorNames };
