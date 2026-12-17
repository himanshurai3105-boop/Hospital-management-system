// Website par dikhne wali doctor ki jaankari (degree, designation, din, timing...) ki jaanch.
// Admin aur doctor dono yahi function use karte hain, taaki dono jagah ek jaise niyam rahein.
// Ye sirf dikhane ke liye hai: booking ka asli samay shift system se hi chalta hai.

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/; // 24 ghante wala "HH:MM"
const MAX_SESSIONS = 3;

const fail = (message) => Object.assign(new Error(message), { status: 400 });
const text = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

// body se sirf wahi fields lo jo bheje gaye; galat ho to error (status 400)
const cleanDoctorProfile = (b = {}) => {
  const out = {};
  if (b.qualifications !== undefined) out.qualifications = text(b.qualifications, 300);
  if (b.designation !== undefined) out.designation = text(b.designation, 80);
  if (b.about !== undefined) out.about = String(b.about ?? "").trim().slice(0, 800);

  if (b.languages !== undefined) {
    const list = Array.isArray(b.languages) ? b.languages : String(b.languages || "").split(",");
    out.languages = [...new Set(list.map((l) => text(l, 20)).filter(Boolean))].slice(0, 6);
  }

  if (b.availableDays !== undefined) {
    if (!Array.isArray(b.availableDays)) throw fail("Invalid available days");
    const bad = b.availableDays.find((d) => !DAYS.includes(d));
    if (bad !== undefined) throw fail("Invalid available days");
    out.availableDays = DAYS.filter((d) => b.availableDays.includes(d)); // Mon..Sun ke kram mein
  }

  if (b.sessions !== undefined) {
    if (!Array.isArray(b.sessions) || b.sessions.length > MAX_SESSIONS) {
      throw fail(`Add up to ${MAX_SESSIONS} timings`);
    }
    const sessions = b.sessions.map((s) => ({ start: String(s?.start || ""), end: String(s?.end || "") }));
    for (const s of sessions) {
      if (!TIME.test(s.start) || !TIME.test(s.end)) throw fail("Enter timings like 10:00 and 14:00");
      if (mins(s.end) <= mins(s.start)) throw fail("End time must be after start time");
    }
    sessions.sort((a, b2) => mins(a.start) - mins(b2.start));
    for (let i = 1; i < sessions.length; i += 1) {
      if (mins(sessions[i].start) < mins(sessions[i - 1].end)) throw fail("Timings overlap. Please fix them.");
    }
    out.sessions = sessions;
  }

  if (b.availableTime !== undefined) out.availableTime = text(b.availableTime, 50);
  return out;
};

// Public API mein jaane wale doctor fields (email/phone/salary kabhi nahi)
const PUBLIC_DOCTOR_FIELDS =
  "name specialization experience fees shiftType bookingType avgConsultationTime profilePhoto availableDays availableTime dailyCapacity qualifications designation about languages sessions";

module.exports = { cleanDoctorProfile, PUBLIC_DOCTOR_FIELDS, DAYS };
