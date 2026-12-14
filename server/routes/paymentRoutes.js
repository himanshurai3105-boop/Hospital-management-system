const express = require("express");
const router = express.Router();
const {
  createRazorpayOrder,
  verifyMedicineOrderPayment,
  verifyAppointmentPayment,
  verifyRoomBookingPayment,
} = require("../controllers/paymentController");
const { protect, authorize } = require("../middleware/authMiddleware");

// create-order: patient, receptionist aur pharmacist (staff) teeno use karte hain
router.post("/create-order", protect, authorize("patient", "receptionist", "staff"), createRazorpayOrder);
router.post("/verify/medicine-order", protect, authorize("patient"), verifyMedicineOrderPayment);
router.post("/verify/appointment", protect, authorize("patient"), verifyAppointmentPayment);
router.post("/verify/room-booking", protect, authorize("patient"), verifyRoomBookingPayment);

module.exports = router;
