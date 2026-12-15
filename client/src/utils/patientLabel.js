// Appointment / report kis vyakti ke liye hai: family member ho to uska naam, warna account wala
const RELATION_LABEL = {
  spouse: "Spouse",
  father: "Father",
  mother: "Mother",
  son: "Son",
  daughter: "Daughter",
  brother: "Brother",
  sister: "Sister",
  grandparent: "Grandparent",
  other: "Family",
};

export const relationLabel = (r) => RELATION_LABEL[r] || "Family";

export const patientName = (x) => x?.forMember?.name || x?.patient?.name || "";

// Doctor/staff ke liye chhoti line: "Father of Ravi Kumar"
export const patientNote = (x) =>
  x?.forMember?.name ? `${relationLabel(x.forMember.relation)} of ${x.patient?.name || "account holder"}` : "";

export const patientAgeSex = (x) => {
  const p = x?.forMember?.name ? x.forMember : x?.patient;
  if (!p) return "";
  return [p.age != null ? `${p.age} yrs` : "", p.gender || ""].filter(Boolean).join(", ");
};
