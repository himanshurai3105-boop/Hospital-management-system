const nodemailer = require("nodemailer");

const escHtml = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const parseFrom = (s) => {
  const m = String(s || "").match(/^\s*"?([^"<]*)"?\s*<([^>]+)>\s*$/);
  return m ? { name: m[1].trim(), email: m[2].trim() } : { email: String(s || "").trim() };
};

const fromAddress = () => process.env.MAIL_FROM || process.env.SMTP_USER || "";

const mailConfigured = () =>
  !!fromAddress() && !!(process.env.BREVO_API_KEY || (process.env.SMTP_HOST && process.env.SMTP_USER));

// Link banane ke liye frontend ka address
const appUrl = () =>
  (process.env.APP_URL || (process.env.CLIENT_URL || "").split(",")[0] || "http://localhost:5173")
    .trim()
    .replace(/\/$/, "");

const layout = (title, bodyHtml, button) => `
<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px">
  <h2 style="color:#0d6efd;margin:0 0 12px">🏥 CityCare Hospital</h2>
  <h3 style="margin:0 0 12px">${escHtml(title)}</h3>
  <div style="color:#374151;line-height:1.55">${bodyHtml}</div>
  ${button ? `<p style="margin:24px 0"><a href="${escHtml(button.url)}" style="background:#0d6efd;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;display:inline-block">${escHtml(button.label)}</a></p>` : ""}
  <p style="color:#9ca3af;font-size:12px;margin-top:24px">This is an automated message. Please do not reply.</p>
</div>`;

let transporter = null;
const smtp = () =>
  transporter ||
  (transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true", // port 465 par true
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  }));

const sendMail = async ({ to, subject, html }) => {
  if (!mailConfigured()) throw new Error("Email is not configured");

  if (process.env.BREVO_API_KEY) {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": process.env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ sender: parseFrom(fromAddress()), to: [{ email: to }], subject, htmlContent: html }),
    });
    if (!res.ok) throw new Error(`Brevo ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return;
  }
  await smtp().sendMail({ from: fromAddress(), to, subject, html });
};

// Mail fail ho to kaam na rukey, sirf log
const sendMailSafe = async (opts) => {
  try {
    await sendMail(opts);
    return true;
  } catch (e) {
    console.error("Email failed:", e.message);
    return false;
  }
};

module.exports = { sendMail, sendMailSafe, mailConfigured, escHtml, layout, appUrl };