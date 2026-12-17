import { HOSPITAL } from "../config/hospitalInfo";

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// "14:00" -> "2:00 PM"
export const fmt12 = (t) => {
  const [h, m] = String(t || "").split(":").map(Number);
  if (!Number.isFinite(h)) return "";
  return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

// ["Mon","Tue","Wed","Sat"] -> ["Mon – Wed", "Sat"] (lagataar din ek saath)
// tr = Hindi ke liye t() (din ke naam ek-ek karke badalte hain)
export const dayRuns = (days = [], tr = (x) => x) => {
  const idx = DAYS.map((d, i) => (days.includes(d) ? i : -1)).filter((i) => i >= 0);
  const runs = [];
  for (const i of idx) {
    const last = runs[runs.length - 1];
    if (last && i === last[1] + 1) last[1] = i;
    else runs.push([i, i]);
  }
  const n = (i) => tr(DAYS[i]);
  return runs.map(([a, b]) => (a === b ? n(a) : b === a + 1 ? `${n(a)}, ${n(b)}` : `${n(a)} – ${n(b)}`));
};

// Shift ke timings config ke "hours" se (label mein day/night/emergency dhoondh ke)
export const shiftHours = (shift) => HOSPITAL.hours.find(([label]) => label.toLowerCase().includes(shift || "day"))?.[1];

// Doctor kab milte hain: [{ days: ["Mon – Sat"], times: ["10:00 AM – 2:00 PM", ...] }]
// Admin/doctor ne timing nahi bhari ho to shift ka samay
export const doctorTimes = (d) => {
  if (d?.sessions?.length) return d.sessions.map((s) => `${fmt12(s.start)} – ${fmt12(s.end)}`);
  if (d?.availableTime) return [d.availableTime];
  const h = shiftHours(d?.shiftType);
  return h ? [h] : [];
};

// ---- Admin/doctor ke form ke liye ----
export const emptyDoctorProfile = () => ({
  qualifications: "",
  designation: "",
  about: "",
  languages: "",
  availableDays: [],
  sessions: [],
});

export const doctorProfileFrom = (d = {}) => ({
  qualifications: d.qualifications || "",
  designation: d.designation || "",
  about: d.about || "",
  languages: (d.languages || []).join(", "),
  availableDays: d.availableDays || [],
  sessions: (d.sessions || []).map((s) => ({ start: s.start, end: s.end })),
});

// Server ko bhejne ke liye (khaali timing hata do)
export const doctorProfilePayload = (v) => ({
  qualifications: v.qualifications,
  designation: v.designation,
  about: v.about,
  languages: v.languages,
  availableDays: v.availableDays,
  sessions: v.sessions.filter((s) => s.start && s.end),
});
