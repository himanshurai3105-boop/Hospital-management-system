// Patient ko WhatsApp (Meta WhatsApp Cloud API) par message. WhatsApp set nahi hai to email.
// Dono set nahi hain to chup-chaap skip: notification ki wajah se booking kabhi fail nahi hoti.
//
// .env mein (WhatsApp ke liye):
//   WHATSAPP_TOKEN=...              Meta app ka permanent access token
//   WHATSAPP_PHONE_NUMBER_ID=...    WhatsApp Business number ki ID
//   WHATSAPP_TEMPLATE_LANG=en       templates jis language mein approve hue
// Meta mein ye templates banwane honge (naam aur {{1}}, {{2}}... ka order wahi rakhna):
//   hms_booking_confirmed   : {{1}} naam, {{2}} doctor, {{3}} date, {{4}} token/time
//   hms_turn_soon           : {{1}} naam, {{2}} doctor, {{3}} token, {{4}} kitne log aage
//   hms_appointment_cancelled: {{1}} naam, {{2}} doctor, {{3}} date, {{4}} refund ki jaankari
//   hms_lab_report_ready    : {{1}} naam, {{2}} test ka naam
//   hms_follow_up_reminder  : {{1}} naam, {{2}} doctor, {{3}} follow-up date

const User = require("../models/User");
const { sendMailSafe, mailConfigured, layout, escHtml, appUrl } = require("./mailer");

const TZ = "Asia/Kolkata";
const waConfigured = () => !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);

// "9876543210" -> "919876543210"
const toWaNumber = (phone) => {
  const d = String(phone || "").replace(/\D/g, "");
  if (/^[6-9]\d{9}$/.test(d)) return `91${d}`;
  if (/^91[6-9]\d{9}$/.test(d)) return d;
  return null;
};

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-GB", { timeZone: TZ, day: "2-digit", month: "short", year: "numeric" }) : "";

const sendWhatsApp = async (phone, template, params) => {
  const to = toWaNumber(phone);
  if (!waConfigured() || !to) return false;
  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: template,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" },
          components: [
            { type: "body", parameters: params.map((p) => ({ type: "text", text: String(p ?? "-").slice(0, 200) })) },
          ],
        },
      }),
    });
    if (!res.ok) {
      console.error(`WhatsApp ${template} failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
      return false;
    }
    return true;
  } catch (e) {
    console.error(`WhatsApp ${template} failed:`, e.message);
    return false;
  }
};

// Har event ka WhatsApp template + email ka text
const EVENTS = {
  booking_confirmed: (d) => ({
    template: "hms_booking_confirmed",
    params: [d.name, d.doctor, d.date, d.slot],
    subject: "Appointment confirmed",
    html: `<p>Hello ${escHtml(d.name)},</p><p>Your appointment with <strong>${escHtml(d.doctor)}</strong> on <strong>${escHtml(d.date)}</strong> is confirmed (${escHtml(d.slot)}).</p>`,
    link: "/patient/history",
  }),
  turn_soon: (d) => ({
    template: "hms_turn_soon",
    params: [d.name, d.doctor, d.slot, d.ahead],
    subject: "Your turn is coming up",
    html: `<p>Hello ${escHtml(d.name)},</p><p>Only <strong>${escHtml(d.ahead)}</strong> patient(s) are ahead of you for <strong>${escHtml(d.doctor)}</strong> (${escHtml(d.slot)}). Please reach the hospital.</p>`,
    link: "/patient/my-queue",
  }),
  appointment_cancelled: (d) => ({
    template: "hms_appointment_cancelled",
    params: [d.name, d.doctor, d.date, d.refund],
    subject: "Your appointment was cancelled",
    html: `<p>Hello ${escHtml(d.name)},</p><p>Your appointment with <strong>${escHtml(d.doctor)}</strong> on <strong>${escHtml(d.date)}</strong> was cancelled. ${escHtml(d.refund)}</p>`,
    link: "/patient/history",
  }),
  follow_up_reminder: (d) => ({
    template: "hms_follow_up_reminder",
    params: [d.name, d.doctor, d.date],
    subject: "Reminder: your follow-up visit",
    html: `<p>Hello ${escHtml(d.name)},</p><p>${escHtml(d.doctor)} asked you to come back for a follow-up on <strong>${escHtml(d.date)}</strong>. You can book your visit from your account.</p>`,
    link: "/patient/reports",
  }),
  lab_report_ready: (d) => ({
    template: "hms_lab_report_ready",
    params: [d.name, d.test],
    subject: "Your lab report is ready",
    html: `<p>Hello ${escHtml(d.name)},</p><p>Your <strong>${escHtml(d.test)}</strong> report is ready. You can view and download it from your account.</p>`,
    link: "/patient/reports",
  }),
};

/**
 * notify(patientIdOrUser, event, data, { emailFallback = true })
 * Kabhi throw nahi karta, await karne ki zaroorat nahi.
 */
const notify = async (patient, event, data = {}, opts = {}) => {
  try {
    const build = EVENTS[event];
    if (!build) return;
    const user =
      patient && patient.phone !== undefined && patient.name
        ? patient
        : await User.findById(patient?._id || patient).select("name email phone").lean();
    if (!user) return;

    const msg = build({ name: user.name, ...data });
    const sent = await sendWhatsApp(user.phone, msg.template, msg.params);
    if (!sent && opts.emailFallback !== false && user.email && mailConfigured()) {
      await sendMailSafe({
        to: user.email,
        subject: msg.subject,
        html: layout(msg.subject, msg.html, { url: `${appUrl()}${msg.link}`, label: "Open my account" }),
      });
    }
  } catch (e) {
    console.error(`notify ${event} failed:`, e.message);
  }
};

// Appointment se seedha "booking confirmed"
const notifyBooking = async (appt) => {
  try {
    const doctor = await User.findById(appt.doctor).select("name").lean();
    notify(appt.patient, "booking_confirmed", {
      doctor: doctor ? `Dr. ${doctor.name}` : "your doctor",
      date: appt.queueDate ? fmtDate(`${appt.queueDate}T00:00:00+05:30`) : fmtDate(appt.date),
      slot: appt.timeSlot,
    });
  } catch (e) {
    console.error("notifyBooking failed:", e.message);
  }
};

const notifyCancelled = async (appt, refundText) => {
  try {
    const doctor = await User.findById(appt.doctor).select("name").lean();
    notify(appt.patient, "appointment_cancelled", {
      doctor: doctor ? `Dr. ${doctor.name}` : "your doctor",
      date: fmtDate(appt.date),
      refund: refundText || "",
    });
  } catch (e) {
    console.error("notifyCancelled failed:", e.message);
  }
};

module.exports = { notify, notifyBooking, notifyCancelled, waConfigured, toWaNumber, fmtDate, sendWhatsApp };
