const mongoose = require("mongoose");
const Medicine = require("../models/Medicine");
const MedicineOrder = require("../models/MedicineOrder");

// @route GET /api/medicines
// @desc  Public/patient - view all medicines
exports.getAllMedicines = async (req, res) => {
  try {
    const medicines = await Medicine.find();
    res.json(medicines);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route POST /api/medicines
// @desc  Admin - add a medicine
exports.addMedicine = async (req, res) => {
  try {
    const { name, category, manufacturer, price, stock, description } = req.body;
    const medicine = await Medicine.create({ name, category, manufacturer, price, stock, description });
    res.status(201).json(medicine);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route PUT /api/medicines/:id
// @desc  Admin - edit a medicine
exports.editMedicine = async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) return res.status(404).json({ message: "Medicine not found" });

    const allowedFields = ["name", "category", "manufacturer", "price", "stock", "description"];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) medicine[field] = req.body[field];
    });

    await medicine.save();
    res.json(medicine);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route DELETE /api/medicines/:id
// @desc  Admin - delete a medicine
exports.deleteMedicine = async (req, res) => {
  try {
    const medicine = await Medicine.findByIdAndDelete(req.params.id);
    if (!medicine) return res.status(404).json({ message: "Medicine not found" });
    res.json({ message: "Medicine removed successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route POST /api/medicines/order
// @desc  Patient - place an order
exports.placeOrder = async (req, res) => {
  const taken = []; // jitna stock ghataya, galti par wapas
  try {
    const { items } = req.body; // [{ medicineId, quantity }]

    if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
      return res.status(400).json({ message: "Order must have 1 to 30 items" });
    }

    // Pehle sab check karo (galat quantity se stock badh jaata tha / total minus ho jaata tha)
    const seen = new Set();
    for (const item of items) {
      const qty = Number(item?.quantity);
      if (!mongoose.isValidObjectId(item?.medicineId)) return res.status(400).json({ message: "Invalid medicine" });
      if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
        return res.status(400).json({ message: "Quantity must be a whole number between 1 and 100" });
      }
      if (seen.has(String(item.medicineId))) return res.status(400).json({ message: "Same medicine added twice" });
      seen.add(String(item.medicineId));
    }

    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const qty = Number(item.quantity);
      // Ek hi query mein check + ghatana, taaki do log ek saath aakhri stock na le lein
      const medicine = await Medicine.findOneAndUpdate(
        { _id: item.medicineId, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
        { new: true }
      );
      if (!medicine) {
        const exists = await Medicine.findById(item.medicineId).select("name");
        throw Object.assign(new Error(exists ? `Insufficient stock for ${exists.name}` : "Medicine not found"), {
          status: exists ? 400 : 404,
        });
      }
      taken.push({ id: medicine._id, qty });

      totalAmount += medicine.price * qty;
      orderItems.push({ medicine: medicine._id, quantity: qty, priceAtOrder: medicine.price });
    }

    const order = await MedicineOrder.create({
      patient: req.user._id,
      items: orderItems,
      totalAmount: Math.round(totalAmount * 100) / 100,
    });

    res.status(201).json(order);
  } catch (error) {
    for (const t of taken) {
      await Medicine.updateOne({ _id: t.id }, { $inc: { stock: t.qty } }).catch(() => {});
    }
    if (error.status) return res.status(error.status).json({ message: error.message });
    console.error(error);
    res.status(500).json({ message: "Could not place the order" });
  }
};

// @route GET /api/medicines/my-orders
// @desc  Patient - view their orders
exports.getMyOrders = async (req, res) => {
  try {
    const orders = await MedicineOrder.find({ patient: req.user._id })
      .populate("items.medicine", "name price")
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route GET /api/medicines/orders/all
// @desc  Admin - view all orders
exports.getAllOrders = async (req, res) => {
  try {
    const orders = await MedicineOrder.find()
      .populate("patient", "name email phone")
      .populate("items.medicine", "name price")
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route PUT /api/medicines/orders/:id/status
// @desc  Admin - update order status
exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["pending", "confirmed", "delivered", "cancelled"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    const order = await MedicineOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.status === "cancelled") return res.status(400).json({ message: "This order is already cancelled" });

    const wasCancelled = status === "cancelled";
    order.status = status;
    await order.save();

    // Cancel par dawai wapas stock mein
    if (wasCancelled) {
      for (const it of order.items) {
        await Medicine.updateOne({ _id: it.medicine }, { $inc: { stock: it.quantity } });
      }
    }
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};