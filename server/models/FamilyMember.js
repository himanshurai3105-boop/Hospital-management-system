const mongoose = require("mongoose");

// Ek patient account ke andar ghar ke log (maa, papa, bachche...).
// Inka alag login nahi hota: account wala inke liye booking karta hai aur inki reports dekhta hai.
const RELATIONS = ["spouse", "father", "mother", "son", "daughter", "brother", "sister", "grandparent", "other"];

const familyMemberSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    relation: { type: String, enum: RELATIONS, required: true },
    age: { type: Number, min: 0, max: 120 },
    gender: { type: String, enum: ["male", "female", "other"] },
    phone: { type: String, match: [/^[6-9]\d{9}$/, "Please enter a valid 10-digit phone number"] },
    // Hatane par record nahi mitate, kyunki purani reports isi member se judi hain
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

familyMemberSchema.index({ owner: 1, isActive: 1 });

module.exports = mongoose.model("FamilyMember", familyMemberSchema);
module.exports.RELATIONS = RELATIONS;
