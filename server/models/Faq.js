const mongoose = require("mongoose");

const faqSchema = new mongoose.Schema(
  {
    category: { type: String, required: true, trim: true, maxlength: 40 },
    question: { type: String, required: true, trim: true, maxlength: 200 },
    answer: { type: String, required: true, trim: true, maxlength: 2000 },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true }, // false = website par nahi dikhega
  },
  { timestamps: true }
);

faqSchema.index({ order: 1, createdAt: 1 });

module.exports = mongoose.model("Faq", faqSchema);