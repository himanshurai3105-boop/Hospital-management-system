const Razorpay = require("razorpay");
const mongoose = require("mongoose");
const MedicineOrder = require("../models/MedicineOrder");
const Appointment = require("../models/Appointment");
const RoomBooking = require("../models/RoomBooking");
const { verifyPayment } = require("../utils/payments");
const { issueRefund } = require("../utils/refunds");

const razorpay = () =>
  new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });

const MAX_AMOUNT = 500000; // ₹5 lakh, ek order ki upper limit

// Payment verify karke record ko "paid" karta hai. Galat amount par paisa wapas.
const settle = async (res, { body, expectedRupees, patient, markPaid }) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
  try {
    await verifyPayment({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
      expectedRupees,
    });
  } catch (e) {
    if (e.refundable) {
      const r = await issueRefund({ paymentId: razorpay_payment_id, reason: "other", note: e.message, patient });
      return res.status(400).json({
        message: `${e.message}. ${r.ok ? "The payment will be refunded." : `Contact support (Payment ID: ${razorpay_payment_id}).`}`,
      });
    }
    return res.status(e.status || 500).json({ message: e.message });
  }
  const doc = await markPaid({ razorpayOrderId: razorpay_order_id, razorpayPaymentId: razorpay_payment_id });
  return doc;
};

// @route POST /api/payments/create-order
exports.createRazorpayOrder = async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) {
      return res.status(400).json({ message: "Invalid amount" });
    }

    const order = await razorpay().orders.create({
      amount: Math.round(amount * 100),
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    });
    res.json({ orderId: order.id, amount: order.amount, currency: order.currency, keyId: process.env.RAZORPAY_KEY_ID });
  } catch (error) {
    console.error("create-order failed:", error?.error?.description || error.message);
    res.status(500).json({ message: "Could not start the payment. Please try again." });
  }
};

// @route POST /api/payments/verify/medicine-order
exports.verifyMedicineOrderPayment = async (req, res) => {
  try {
    const { orderId } = req.body;
    if (!mongoose.isValidObjectId(orderId)) return res.status(400).json({ message: "Invalid order" });

    const order = await MedicineOrder.findOne({ _id: orderId, patient: req.user._id });
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.paymentStatus === "paid") return res.status(409).json({ message: "This order is already paid" });
    if (order.status === "cancelled") return res.status(400).json({ message: "This order was cancelled" });

    const saved = await settle(res, {
      body: req.body,
      expectedRupees: order.totalAmount,
      patient: req.user._id,
      markPaid: (ids) =>
        MedicineOrder.findOneAndUpdate(
          { _id: order._id, paymentStatus: "unpaid" },
          { $set: { paymentStatus: "paid", ...ids } },
          { new: true }
        ),
    });
    if (res.headersSent) return;
    if (!saved) return res.status(409).json({ message: "This order is already paid" });
    res.json({ message: "Payment verified successfully", order: saved });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Payment verification failed. Contact support if money was deducted." });
  }
};

// Room ke din (frontend ke calculateAmount jaisa hi)
const roomAmount = (booking) => {
  const days = Math.max(1, Math.ceil((new Date(booking.toDate) - new Date(booking.fromDate)) / 86400000));
  return days * (booking.room?.pricePerDay || 0);
};

// @route POST /api/payments/verify/room-booking
exports.verifyRoomBookingPayment = async (req, res) => {
  try {
    const { bookingId } = req.body;
    if (!mongoose.isValidObjectId(bookingId)) return res.status(400).json({ message: "Invalid booking" });

    const booking = await RoomBooking.findOne({ _id: bookingId, patient: req.user._id }).populate("room", "pricePerDay");
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    if (booking.paymentStatus === "paid") return res.status(409).json({ message: "This booking is already paid" });
    if (booking.status === "cancelled") return res.status(400).json({ message: "This booking was cancelled" });

    const saved = await settle(res, {
      body: req.body,
      expectedRupees: roomAmount(booking),
      patient: req.user._id,
      markPaid: (ids) =>
        RoomBooking.findOneAndUpdate(
          { _id: booking._id, paymentStatus: "unpaid" },
          { $set: { paymentStatus: "paid", ...ids } },
          { new: true }
        ),
    });
    if (res.headersSent) return;
    if (!saved) return res.status(409).json({ message: "This booking is already paid" });
    res.json({ message: "Payment verified successfully", booking: saved });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Payment verification failed. Contact support if money was deducted." });
  }
};

// @route POST /api/payments/verify/appointment
// @desc  Patient ki apni unpaid appointment ka payment
exports.verifyAppointmentPayment = async (req, res) => {
  try {
    const { appointmentId } = req.body;
    if (!mongoose.isValidObjectId(appointmentId)) return res.status(400).json({ message: "Invalid appointment" });

    const appointment = await Appointment.findOne({ _id: appointmentId, patient: req.user._id }).populate("doctor", "fees");
    if (!appointment) return res.status(404).json({ message: "Appointment not found" });
    if (appointment.paymentStatus !== "unpaid") return res.status(409).json({ message: "This appointment is already paid" });
    // Patient khud online de raha hai: online wali chhoot milti hai
    const dueOnline = require("../utils/pricing").onlineFee(appointment.doctor?.fees || 0);

    const saved = await settle(res, {
      body: req.body,
      expectedRupees: dueOnline,
      patient: req.user._id,
      markPaid: (ids) =>
        Appointment.findOneAndUpdate(
          { _id: appointment._id, paymentStatus: "unpaid" },
          { $set: { paymentStatus: "paid", paymentMethod: "online", amountPaid: dueOnline, ...ids } },
          { new: true }
        ),
    });
    if (res.headersSent) return;
    if (!saved) return res.status(409).json({ message: "This appointment is already paid" });
    res.json({ message: "Payment verified successfully", appointment: saved });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Payment verification failed. Contact support if money was deducted." });
  }
};
