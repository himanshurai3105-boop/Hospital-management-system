const mongoose = require("mongoose");
const FamilyMember = require("../models/FamilyMember");

// memberId khaali = booking account wale ke apne liye.
// Warna member isi account ka hona chahiye aur hataya hua nahi.
// Lautata hai { memberId, snapshot } ya { status, message } (galti)
const resolveMember = async (ownerId, memberId) => {
  if (!memberId || memberId === "self") return { memberId: null, snapshot: undefined };
  if (!mongoose.isValidObjectId(memberId)) return { status: 400, message: "Invalid family member" };
  const m = await FamilyMember.findOne({ _id: memberId, owner: ownerId, isActive: true }).lean();
  if (!m) return { status: 404, message: "Family member not found" };
  return {
    memberId: m._id,
    snapshot: { member: m._id, name: m.name, relation: m.relation, age: m.age, gender: m.gender },
  };
};

// "Ek din ek appointment" ka niyam har vyakti par alag lagta hai (khud / har member)
const personFilter = (patientId, memberId) => ({
  patient: patientId,
  "forMember.member": memberId || null, // null = khud (field hi nahi hai)
});

// Lab/PDF ke liye: order family member ka ho to "patient" mein usi ka naam, umar, ling
// (normal range inhi par depend karti hai). Hospital ID account wale ki rehti hai.
const asPatient = (doc) => {
  if (!doc?.forMember?.name) return doc;
  const acct = doc.patient || {};
  return {
    ...doc,
    patient: {
      ...acct,
      name: doc.forMember.name,
      age: doc.forMember.age,
      gender: doc.forMember.gender,
      accountName: acct.name,
      relation: doc.forMember.relation,
    },
  };
};

module.exports = { resolveMember, personFilter, asPatient };
