const PDFDocument = require("pdfkit");
const QRCode = require("qrcode");
const { appUrl } = require("./mailer");

// Doctor ki report ka printable prescription (Rx), QR code ke saath.
// QR scan karne par /verify/<code> khulta hai jahan chemist asli prescription check kar sakta hai.

const HOSPITAL_NAME = process.env.HOSPITAL_NAME || "CityCare Hospital";
const C = { text: "#111827", muted: "#6b7280", brand: "#0d6efd", line: "#d1d5db", head: "#eef3ff" };

const dateOnly = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" }) : "-";

exports.verifyUrl = (code) => `${appUrl()}/verify/${code}`;

exports.streamRxPdf = async (res, report, labOrders = []) => {
  const qr = await QRCode.toBuffer(exports.verifyUrl(report.verifyCode), { margin: 1, width: 220, errorCorrectionLevel: "M" });

  const doc = new PDFDocument({ size: "A4", margin: 40 });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="prescription-${report.verifyCode}.pdf"`);
  res.setHeader("Cache-Control", "no-store");
  doc.pipe(res);

  const L = 40;
  const W = 515;
  // Family member ke liye report ho to PDF par usi ka naam/umar; Hospital ID account wale ki
  const acct = report.patient || {};
  const fm = report.forMember?.name ? report.forMember : null;
  const p = fm ? { name: fm.name, age: fm.age, gender: fm.gender, hospitalId: acct.hospitalId } : acct;
  const d = report.doctor || {};
  const bottom = 770;
  const ensure = (y, need) => {
    if (y + need <= bottom) return y;
    doc.addPage();
    return 40;
  };

  // ---- Header band ----
  doc.rect(0, 0, 595, 78).fill(C.brand);
  doc.fillColor("#fff").font("Helvetica-Bold").fontSize(20).text(HOSPITAL_NAME, L, 22, { width: 330 });
  doc.font("Helvetica").fontSize(10).text("Outpatient Prescription", L, 48, { width: 330 });
  doc.font("Helvetica-Bold").fontSize(12).text(`Dr. ${d.name || "-"}`, 300, 24, { width: W - 260, align: "right" });
  doc.font("Helvetica").fontSize(10).text(d.specialization || "", 300, 42, { width: W - 260, align: "right" });

  // ---- Patient block ----
  let y = 96;
  const info = (label, value, x, yy, w = 170) => {
    doc.font("Helvetica").fontSize(9).fillColor(C.muted).text(label, x, yy, { width: 75, lineBreak: false });
    doc.font("Helvetica-Bold").fontSize(10).fillColor(C.text).text(String(value ?? "-"), x + 75, yy, { width: w, lineBreak: false, ellipsis: true });
  };
  info("Patient", p.name, L, y);
  info("Date", dateOnly(report.createdAt), 320, y, 120);
  y += 17;
  if (fm) info("Account", `${acct.hospitalId || "-"} (${acct.name || "-"})`, L, y);
  else info("Hospital ID", p.hospitalId, L, y);
  info("Rx No.", report.verifyCode, 320, y, 120);
  y += 17;
  info("Age / Sex", `${p.age ?? "-"} / ${p.gender ?? "-"}`, L, y);
  if (report.followUpDate) info("Follow-up", dateOnly(report.followUpDate), 320, y, 120);
  y += 24;
  doc.moveTo(L, y).lineTo(L + W, y).strokeColor(C.line).lineWidth(1).stroke();
  y += 14;

  const section = (title) => {
    y = ensure(y, 40);
    doc.font("Helvetica-Bold").fontSize(11).fillColor(C.brand).text(title, L, y);
    y += 16;
  };
  const para = (txt) => {
    doc.font("Helvetica").fontSize(10.5).fillColor(C.text).text(String(txt), L, y, { width: W });
    y = doc.y + 12;
  };

  section("Diagnosis");
  para(report.diagnosis);

  // ---- Medicines (Rx) ----
  const meds = report.prescribedMedicines || [];
  if (meds.length) {
    y = ensure(y, 60);
    doc.font("Helvetica-Bold").fontSize(24).fillColor(C.brand).text("Rx", L, y - 2); // standard PDF font mein ℞ symbol nahi hota
    y += 30;
    const header = () => {
      doc.rect(L, y, W, 20).fill(C.head);
      doc.fillColor(C.text).font("Helvetica-Bold").fontSize(9.5);
      doc.text("#", L + 6, y + 6, { width: 20 });
      doc.text("Medicine", L + 30, y + 6, { width: 340 });
      doc.text("Qty", L + 400, y + 6, { width: 60 });
      doc.text("Status", L + 450, y + 6, { width: 60 });
      y += 24;
    };
    header();
    meds.forEach((m, i) => {
      if (y > bottom - 20) {
        doc.addPage();
        y = 40;
        header();
      }
      doc.font("Helvetica").fontSize(10.5).fillColor(C.text);
      doc.text(String(i + 1), L + 6, y, { width: 20 });
      doc.font("Helvetica-Bold").text(m.medicine?.name || "Medicine", L + 30, y, { width: 360, lineBreak: false, ellipsis: true });
      doc.font("Helvetica").text(String(m.quantity), L + 400, y, { width: 40 });
      doc.fillColor(m.status === "dispensed" ? "#15803d" : C.muted).fontSize(9).text(m.status === "dispensed" ? "Given" : "Pending", L + 450, y + 1, { width: 60 });
      y += 20;
      doc.moveTo(L, y - 5).lineTo(L + W, y - 5).strokeColor(C.line).lineWidth(0.5).stroke();
    });
    y += 8;
  }

  if (report.prescription) {
    section("Instructions");
    para(report.prescription);
  }

  const labs = labOrders.filter((o) => o.status !== "cancelled");
  if (labs.length) {
    section("Lab tests advised");
    para(labs.map((o) => `• ${o.testName}${o.priority === "urgent" ? " (urgent)" : ""}`).join("\n"));
  }

  if (report.notes) {
    section("Notes");
    para(report.notes);
  }

  // ---- Footer: QR + verify + signature ----
  y = ensure(y, 140);
  y = Math.max(y + 6, bottom - 120);
  doc.moveTo(L, y).lineTo(L + W, y).strokeColor(C.line).lineWidth(1).stroke();
  doc.image(qr, L, y + 10, { width: 95 });
  doc.font("Helvetica-Bold").fontSize(9.5).fillColor(C.text).text("Scan to verify this prescription", L + 105, y + 18, { width: 230 });
  doc.font("Helvetica").fontSize(8.5).fillColor(C.muted)
    .text(`Or open ${exports.verifyUrl(report.verifyCode)}`, L + 105, y + 34, { width: 230 })
    .text("Chemists can confirm the doctor, date and medicines online.", L + 105, doc.y + 4, { width: 230 });

  doc.font("Helvetica-Bold").fontSize(10.5).fillColor(C.text).text(`Dr. ${d.name || "-"}`, 360, y + 48, { width: 195, align: "right" });
  doc.font("Helvetica").fontSize(9).fillColor(C.muted).text(d.specialization || "", 360, y + 63, { width: 195, align: "right" });
  doc.text("Digitally generated, no signature required", 360, y + 78, { width: 195, align: "right" });
  if (report.editedAt) doc.text(`Last updated ${dateOnly(report.editedAt)}`, 360, y + 91, { width: 195, align: "right" });

  doc.end();
};
