const mongoose = require("mongoose");

const ObjectId = mongoose.Schema.Types.ObjectId;

// Doctor ka apna ready prescription (jaise "Viral fever"), report form mein ek click se bhar jata hai
const rxTemplateSchema = new mongoose.Schema(
  {
    doctor: { type: ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    diagnosis: { type: String, trim: true, maxlength: 2000 },
    prescription: { type: String, trim: true, maxlength: 2000 }, // advice
    notes: { type: String, trim: true, maxlength: 2000 },
    followUpDays: { type: Number, min: 0, max: 365 },
    medicines: [
      {
        _id: false,
        medicine: { type: ObjectId, ref: "Medicine", required: true },
        quantity: { type: Number, min: 1, max: 100, default: 1 },
      },
    ],
    labTests: [
      {
        _id: false,
        test: { type: ObjectId, ref: "LabTest", required: true },
        priority: { type: String, enum: ["routine", "urgent"], default: "routine" },
        instructions: { type: String, maxlength: 500 },
      },
    ],
    usedCount: { type: Number, default: 0 },
    lastUsedAt: { type: Date },
  },
  { timestamps: true }
);

rxTemplateSchema.index({ doctor: 1, name: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });

module.exports = mongoose.model("RxTemplate", rxTemplateSchema);
