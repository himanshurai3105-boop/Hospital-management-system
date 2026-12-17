import { getHomeLink } from "./homeRoute";

// "Book" buttons: patient ko seedha booking, baaki logged-in log apne dashboard, naye log signup
export const bookLink = (user, type = "daily", doctorId) => {
  if (!user) return "/signup";
  if (user.role !== "patient") return getHomeLink(user);
  return `/patient/book-appointment?type=${type}${doctorId ? `&doctor=${doctorId}` : ""}`;
};

// Ambulance ka number (alag na ho to hospital ka)
export const ambulancePhone = (H) => H.ambulancePhone || H.phone || "";

export const telHref = (phone) => `tel:${String(phone || "").replace(/[^\d+]/g, "")}`;

// Specialization ka rang: naam se hamesha ek hi rang [background, text]
const TINTS = [
  ["#e8f0fe", "#1355d6"], ["#e6f6f0", "#0e7a55"], ["#fdf1e7", "#b45309"],
  ["#f1ecfd", "#6d3fd1"], ["#e7f5f8", "#0b7285"], ["#fdecef", "#b4233c"],
];
export const tintFor = (name) => TINTS[[...String(name)].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];

// "Dr. Dr. Yash" na bane: naam mein pehle se "Dr." ho to dobara mat lagao
export const drName = (name) => `Dr. ${String(name || "").replace(/^\s*(dr\.\s*|dr\s+)+/i, "").trim()}`;

// "9508984524" -> "+91 95089 84524" (padhne mein aasaan)
export const fmtPhone = (p) => {
  const d = String(p || "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  return /^\d{10}$/.test(d) ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : String(p || "");
};
export const waLink = (p) => {
  const d = String(p || "").replace(/\D/g, "");
  return d ? `https://wa.me/${d.length === 10 ? `91${d}` : d}` : null;
};
