const express = require("express");
const router = express.Router();
const c = require("../controllers/attendanceController");
const { protect, authorize } = require("../middleware/authMiddleware");

const staff = [protect, authorize("doctor", "receptionist", "staff")];
const admin = [protect, authorize("admin")];

router.post("/check-in", ...staff, c.checkIn);
router.post("/check-out", ...staff, c.checkOut);
router.get("/me", ...staff, c.me);

router.get("/day", ...admin, c.day);
router.get("/month", ...admin, c.month);
router.get("/settings", ...admin, c.getSettings);
router.put("/settings", ...admin, c.saveSettings);
router.post("/manual", ...admin, c.manual);

module.exports = router;
