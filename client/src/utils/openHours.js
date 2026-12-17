// HOSPITAL.hours ke text ("10:00 AM – 6:00 PM (lunch ...)", "6:00 – 10:00 AM and 6:00 – 10:00 PM")
// se pata lagao ki abhi (IST) kaunsi shift chal rahi hai. Bracket wali baat (lunch) chhod dete hain.
const RANGE = /(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?\s*[–—-]\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/gi;

const toMin = (h, m, ap) => {
  let hh = Number(h) % 12;
  if (String(ap).toUpperCase() === "PM") hh += 12;
  return hh * 60 + Number(m || 0);
};

export const parseRanges = (text) => {
  const clean = String(text || "").replace(/\([^)]*\)/g, " ");
  const out = [];
  for (const r of clean.matchAll(RANGE)) {
    const endAp = r[6];
    const start = toMin(r[1], r[2], r[3] || endAp); // shuru mein AM/PM na ho to aakhir wala
    const end = toMin(r[4], r[5], endAp);
    out.push([start, end]);
  }
  return out;
};

const inRange = (now, [s, e]) => (s <= e ? now >= s && now < e : now >= s || now < e); // raat 12 ke paar

export const nowMinutesIST = (d = new Date()) => {
  const [h, m] = d.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false }).split(":");
  return (Number(h) % 24) * 60 + Number(m);
};

// [label, time][] -> label jo abhi chal raha hai (ya null)
export const currentShift = (hours, d = new Date()) => {
  const now = nowMinutesIST(d);
  const hit = (hours || []).find(([, time]) => parseRanges(time).some((r) => inRange(now, r)));
  return hit ? hit[0] : null;
};

// Saari shifts milke 24 ghante cover karti hain?
export const coversAllDay = (hours) => {
  const all = (hours || []).flatMap(([, t]) => parseRanges(t));
  if (!all.length) return false;
  for (let m = 0; m < 1440; m += 15) if (!all.some((r) => inRange(m, r))) return false;
  return true;
};
