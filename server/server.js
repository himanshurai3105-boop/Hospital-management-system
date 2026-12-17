process.env.TZ = "Asia/Kolkata"; // sabse upar, kisi require se pehle

const dotenv = require("dotenv");
dotenv.config(); // env sabse pehle, taaki neeche ke saare modules ko mile

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const mongoSanitize = require("express-mongo-sanitize");
const connectDB = require("./config/db");
const { startAutoCancelJob } = require("./jobs/autoCancelAppointments");
const { startQueueRollover } = require("./jobs/queueRollover");
const { startFollowUpReminders } = require("./jobs/followUpReminders");

connectDB();
// DB judte hi doctors ke naam se faltu "Dr." hatao (ek baar ka kaam, baar-baar chalne se nuksaan nahi)
require("mongoose").connection.once("open", () => require("./utils/doctorNames").cleanDoctorNames());

const app = express();

// Render jaise hosts proxy ke peeche hote hain: sahi client IP ke liye
// (1 = ek proxy. Agar Cloudflare jaisa dusra proxy bhi laga do to 2 karna)
app.set("trust proxy", 1);

// Health check (uptime monitor ke liye), rate limit aur CORS se pehle
app.get("/health", (req, res) => res.json({ ok: true }));

app.use(helmet());

// CLIENT_URL mein ek ya kai domain (comma se), end mein "/" nahi
const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((s) => s.trim().replace(/\/$/, ""))
  .filter(Boolean);

const isProd = process.env.NODE_ENV === "production";
if (!isProd) allowedOrigins.push("http://localhost:5173", "http://127.0.0.1:5173");
if (isProd && !process.env.CLIENT_URL) {
  console.warn("WARNING: CLIENT_URL is not set, so no browser origin is allowed by CORS");
}

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true); // Postman / server-to-server
      // Local development: Vite kabhi 5173, kabhi 5174 par chalta hai, localhost ka koi bhi port chalega
      if (!isProd && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) return cb(null, true);
      return cb(null, allowedOrigins.includes(origin));
    },
    credentials: true,
  })
);

// 10kb bahut kam tha: lambi report (diagnosis + dawai + lab tests) ya FAQ import fail ho jaate the
app.use(express.json({ limit: "200kb" }));

// NoSQL injection: Express 5 mein req.query read-only hai, to body aur params hi sanitize
app.use((req, res, next) => {
  if (req.body) req.body = mongoSanitize.sanitize(req.body);
  if (req.params) req.params = mongoSanitize.sanitize(req.params);
  next();
});

// General limit. Hospital WiFi par saare staff ek hi IP se aate hain aur kai pages har 15-30 sec par refresh hote hain
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later" },
});
app.use("/api", generalLimiter);

// Login / register: sirf galat koshishein ginti hain (sahi login limit nahi khata)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts, please try again after 15 minutes" },
});
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);

app.get("/", (req, res) => res.send("Hospital Management API running..."));

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/doctors", require("./routes/doctorRoutes"));
app.use("/api/appointments", require("./routes/appointmentRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/rooms", require("./routes/roomRoutes"));
app.use("/api/reports", require("./routes/reportRoutes"));
app.use("/api/medicines", require("./routes/medicineRoutes"));
app.use("/api/payments", require("./routes/paymentRoutes"));
app.use("/api/equipment", require("./routes/equipmentRoutes"));
app.use("/api/feedback", require("./routes/feedbackRoutes"));
app.use("/api/salary", require("./routes/salaryRoutes"));
app.use("/api/shift-settings", require("./routes/shiftSettingsRoutes"));
app.use("/api/receptionist", require("./routes/receptionistRoutes"));
app.use("/api/room-requests", require("./routes/roomRequestRoutes"));
app.use("/api/pharmacy", require("./routes/pharmacyRoutes"));
app.use("/api/doctor-insights", require("./routes/doctorInsightsRoutes"));
app.use("/api/lab", require("./routes/labRoutes"));
app.use("/api/inquiries", require("./routes/inquiryRoutes"));
app.use("/api/faqs", require("./routes/faqRoutes"));
app.use("/api/auth", require("./routes/passwordRoutes"));
app.use("/api/refunds", require("./routes/refundRoutes"));
app.use("/api/leaves", require("./routes/leaveRoutes"));
app.use("/api/family", require("./routes/familyRoutes"));
app.use("/api/rx-templates", require("./routes/rxTemplateRoutes"));
app.use("/api/packages", require("./routes/packageRoutes"));
app.use("/api/attendance", require("./routes/attendanceRoutes"));
// Jo /api URL exist nahi karta, uska jawab JSON mein
app.use("/api", (req, res) => res.status(404).json({ message: "Route not found" }));

// Global error handler (stack trace client ko kabhi nahi jaata)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  // Galat JSON ya bahut bada data: ye client ki galti hai, 500 nahi
  if (err.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid request data" });
  if (err.type === "entity.too.large") return res.status(413).json({ message: "The data you sent is too large" });
  // Photo upload (multer) ki galti, jaise 3MB se badi file
  if (err.name === "MulterError") {
    return res.status(400).json({ message: err.code === "LIMIT_FILE_SIZE" ? "Image must be under 3 MB" : "Upload failed" });
  }
  // Galat type ki photo (hamara filter ya Cloudinary ne mana kiya)
  if (err.status === 400 && err.message) return res.status(400).json({ message: err.message });
  if (err.http_code === 400) return res.status(400).json({ message: "Please upload a JPG, PNG or WEBP photo" });
  console.error(err.stack);
  res.status(500).json({ message: "Something went wrong. Please try again later." });
});

process.on("unhandledRejection", (reason) => console.error("Unhandled rejection:", reason));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startAutoCancelJob();
  startQueueRollover();
  startFollowUpReminders();
});