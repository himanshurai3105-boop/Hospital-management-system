const express = require("express");
const router = express.Router();
const c = require("../controllers/packageController");
const { protect, authorize } = require("../middleware/authMiddleware");

// Staff aur admin (pehle, taaki "/bookings" ko ":id" na samjha jaaye)
router.get("/admin/all", protect, authorize("admin"), c.adminList);
router.post("/admin/samples", protect, authorize("admin"), c.addSamples);
router.get("/bookings/mine", protect, authorize("patient"), c.myBookings);
router.put("/bookings/:id/cancel", protect, authorize("patient"), c.cancelMine);
router.get("/bookings", protect, authorize("admin", "receptionist", "staff"), c.dayBookings);
router.put("/bookings/:id/status", protect, authorize("admin", "receptionist", "staff"), c.setStatus);
router.post("/precheck", protect, authorize("patient"), c.precheck);
router.post("/book", protect, authorize("patient"), c.book);
router.post("/", protect, authorize("admin"), c.create);

// Public
router.get("/", c.listPublic);
router.get("/:id/slots", c.slots);
router.get("/:id", c.getOne);
router.put("/:id", protect, authorize("admin"), c.update);
router.patch("/:id/active", protect, authorize("admin"), c.setActive);

module.exports = router;
