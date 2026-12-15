// Follow-up date ke helpers (Reports page aur Patient dashboard dono use karte hain)
export const fmtDate = (d) => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

const todayStart = () => {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  return t;
};

// "Follow-up today", "tomorrow", "in 5 days" ya "was due"
export const followUpInfo = (date) => {
  const days = Math.round((new Date(date).setHours(0, 0, 0, 0) - todayStart()) / 86400000);
  if (days < 0) return { days, text: `Was due ${fmtDate(date)}`, color: "secondary", upcoming: false };
  if (days === 0) return { days, text: "Follow-up today", color: "danger", upcoming: true };
  if (days === 1) return { days, text: "Follow-up tomorrow", color: "warning text-dark", upcoming: true };
  return { days, text: `Follow-up in ${days} days (${fmtDate(date)})`, color: "info text-dark", upcoming: true };
};

// Usi doctor ke saath booking page (doctor pehle se chuna hua). memberId = report family member ki ho
export const bookFollowUpLink = (doctor, memberId) =>
  `/patient/book-appointment?type=${doctor?.bookingType === "scheduled" ? "special" : "daily"}&doctor=${doctor?._id}${
    memberId ? `&member=${memberId}` : ""
  }`;
