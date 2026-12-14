const express = require("express");
const router = express.Router();
const {
  createReport,
  updateReport,
  getDoctorReport,
  searchMedicines,
  getDoctorAppointmentsForReport,
  getDoctorReports,
  getMyReports,
  getReportPdf,
  verifyPrescription,
} = require("../controllers/reportController");
const { protect, authorize } = require("../middleware/authMiddleware");
const rateLimit = require("express-rate-limit");

// Public verify page: code guess karne wale ko rokne ke liye
const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many checks, please try again later" },
});

router.get("/verify/:code", verifyLimiter, verifyPrescription); // public

router.post("/", protect, authorize("doctor"), createReport);
router.get("/doctor/appointments", protect, authorize("doctor"), getDoctorAppointmentsForReport);
router.get("/doctor/my-reports", protect, authorize("doctor"), getDoctorReports);
router.get("/doctor/medicines", protect, authorize("doctor"), searchMedicines);
router.get("/doctor/:reportId", protect, authorize("doctor"), getDoctorReport);
router.put("/:reportId", protect, authorize("doctor"), updateReport);
router.get("/my", protect, authorize("patient"), getMyReports);
router.get("/:reportId/pdf", protect, authorize("patient", "doctor", "admin"), getReportPdf);

module.exports = router;