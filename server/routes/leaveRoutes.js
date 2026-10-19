const express = require("express");
const router = express.Router();
const c = require("../controllers/leaveController");
const { protect, authorize } = require("../middleware/authMiddleware");

const staff = [protect, authorize("doctor", "receptionist", "staff")];
const admin = [protect, authorize("admin")];

// static routes /:id se pehle
router.get("/doctors-on-leave", protect, c.doctorsOnLeave);
router.get("/stats", ...admin, c.adminStats);
router.get("/admin/summary", ...admin, c.adminSummary);
router.get("/impact", protect, authorize("doctor"), c.impactForMe);
router.get("/my", ...staff, c.getMy);
router.post("/", ...staff, c.apply);
router.put("/:id/cancel", ...staff, c.cancelMine);
router.put("/:id/review", ...admin, c.review);
router.get("/", ...admin, c.adminList);

module.exports = router;