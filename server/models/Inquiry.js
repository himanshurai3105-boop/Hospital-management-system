const mongoose = require("mongoose");

const ObjectId = mongoose.Schema.Types.ObjectId;

const inquirySchema = new mongoose.Schema(
  {
    reference: { type: String, unique: true, required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true },
    subject: { type: String, required: true, trim: true, maxlength: 150 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    source: { type: String, enum: ["faq", "contact"], default: "contact" },
    // Kis baare mein hai (admin/reception isse chhaant sakte hain)
    topic: { type: String, enum: ["appointment", "checkup", "bill", "report", "other"], default: "other" },
    status: { type: String, enum: ["new", "in_progress", "resolved"], default: "new" },
    user: { type: ObjectId, ref: "User" }, // logged-in ho to link, taaki reply uske "My Queries" mein dikhe
    reply: { type: String, maxlength: 2000 },
    repliedAt: { type: Date },
    repliedBy: { type: ObjectId, ref: "User" },
    // Jawab patient tak kis raaste se gaya (admin ko dikhane ke liye)
    replySent: { email: Boolean, whatsapp: Boolean },
  },
  { timestamps: true }
);

inquirySchema.index({ status: 1, createdAt: -1 });
inquirySchema.index({ user: 1, createdAt: -1 });
inquirySchema.index({ email: 1, createdAt: -1 });

module.exports = mongoose.model("Inquiry", inquirySchema);