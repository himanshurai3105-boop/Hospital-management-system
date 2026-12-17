const express = require("express");
const rateLimit = require("express-rate-limit");
const router = express.Router();
const c = require("../controllers/inquiryController");
const { protect, authorize } = require("../middleware/authMiddleware");

// Ek IP se ghante mein 60 (hospital ke WiFi se kai log ek saath bhej sakte hain).
// Ek hi insaan (email/phone) ki limit controller mein alag se hai: ghante mein 5.
const createLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many messages from this network. Please try again later." },
});

router.post("/", createLimiter, c.createInquiry);
router.get("/my", protect, c.getMyInquiries);
// Admin aur front desk (reception) dono dekhte aur jawab dete hain
router.get("/stats", protect, authorize("admin", "receptionist"), c.getStats);
router.get("/", protect, authorize("admin", "receptionist"), c.listInquiries);
router.put("/:id", protect, authorize("admin", "receptionist"), c.updateInquiry);

module.exports = router;