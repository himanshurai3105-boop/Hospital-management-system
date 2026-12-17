const mongoose = require("mongoose");
const HealthPackage = require("../models/HealthPackage");
const LabTest = require("../models/LabTest");
const PackageBooking = require("../models/PackageBooking");
const S = require("../utils/slotTime");
const { verifyPayment } = require("../utils/payments");
const { issueRefund } = require("../utils/refunds");
const { resolveMember } = require("../utils/family");

// Sample subah khali pet liya jaata hai: 1-1 ghante ke slot
const SLOTS = ["07:00", "08:00", "09:00", "10:00", "11:00"];
const SLOT_CAPACITY = Math.max(1, Number(process.env.PACKAGE_SLOT_CAPACITY) || 8);
const WINDOW_DAYS = 15;
const ACTIVE = ["booked", "sample_collected", "completed"];

const fail = (status, message, extra = {}) => Object.assign(new Error(message), { status, ...extra });
const sendError = (res, error, fallback) => {
  if (error.status) return res.status(error.status).json({ message: error.message });
  if (error.name === "ValidationError") {
    const first = Object.values(error.errors)[0];
    return res.status(400).json({ message: first?.message || "Please check the details" });
  }
  console.error(error);
  return res.status(500).json({ message: fallback });
};
const slotLabel = (s) => {
  const h = Number(s.slice(0, 2));
  const f = (x) => `${((x + 11) % 12) + 1}:00 ${x < 12 ? "AM" : "PM"}`;
  return `${f(h)} – ${f(h + 1)}`;
};

// ---------- Admin ka package form ----------
const num = (v) => (v === "" || v === null || v === undefined ? undefined : Number(v));
const cleanPackage = (b = {}) => {
  const name = String(b.name || "").trim().slice(0, 80);
  if (!name) throw fail(400, "Package name is required");
  const price = num(b.price);
  if (!Number.isFinite(price) || price < 1 || price > 200000) throw fail(400, "Enter a valid price");
  const mrp = num(b.mrp);
  if (mrp !== undefined && (!Number.isFinite(mrp) || mrp < 0 || mrp > 500000)) throw fail(400, "Enter a valid MRP");
  const tests = (Array.isArray(b.tests) ? b.tests : String(b.tests || "").split("\n"))
    .map((t) => String(t).trim().slice(0, 120))
    .filter(Boolean)
    .slice(0, 80);
  if (!tests.length) throw fail(400, "Add at least one test");
  const t = (v, max) => String(v ?? "").trim().slice(0, max);
  return {
    name,
    summary: t(b.summary, 200),
    tests,
    price: Math.round(price),
    mrp: mrp && mrp > price ? Math.round(mrp) : undefined,
    forGender: ["male", "female"].includes(b.forGender) ? b.forGender : "any",
    ageText: t(b.ageText, 40),
    preparation: t(b.preparation, 300),
    reportTime: t(b.reportTime, 60),
    popular: b.popular === true,
    order: Number.isFinite(num(b.order)) ? Math.round(num(b.order)) : 0,
  };
};

// GET /api/packages  (public: sirf chalu packages)
exports.listPublic = async (req, res) => {
  try {
    await seedIfEmpty();
    const list = await HealthPackage.find({ isActive: true }).sort({ order: 1, price: 1 }).lean();
    res.json(list);
  } catch (error) {
    sendError(res, error, "Could not load health packages");
  }
};

// GET /api/packages/:id  (public)
exports.getOne = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw fail(404, "Package not found");
    const p = await HealthPackage.findOne({ _id: req.params.id, isActive: true }).lean();
    if (!p) throw fail(404, "Package not found");
    res.json(p);
  } catch (error) {
    sendError(res, error, "Could not load the package");
  }
};

// GET /api/packages/:id/slots?date=YYYY-MM-DD  (kitni jagah bachi hai)
exports.slots = async (req, res) => {
  try {
    const date = String(req.query.date || "");
    const day = dayInfo(date);
    const counts = await bookedCounts(date);
    res.json({
      date,
      slots: SLOTS.map((s) => ({
        slot: s,
        label: slotLabel(s),
        left: Math.max(0, SLOT_CAPACITY - (counts[s] || 0)),
        open: day.ok && slotOpen(date, s),
      })),
      firstDate: S.getTodayStr(),
      lastDate: S.addDays(S.getTodayStr(), WINDOW_DAYS - 1),
    });
  } catch (error) {
    sendError(res, error, "Could not load the slots");
  }
};

const dayInfo = (date) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw fail(400, "Invalid date");
  const today = S.getTodayStr();
  const last = S.addDays(today, WINDOW_DAYS - 1);
  return { ok: date >= today && date <= last };
};
// Aaj ka slot tabhi jab shuru hone mein kam se kam 1 ghanta baaki ho
const slotOpen = (date, slot) => {
  if (date !== S.getTodayStr()) return true;
  return Number(slot.slice(0, 2)) * 60 - S.getNowMinutes() >= 60;
};
const bookedCounts = async (date) => {
  const rows = await PackageBooking.aggregate([
    { $match: { date, status: { $in: ACTIVE } } },
    { $group: { _id: "$slot", n: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((r) => [r._id, r.n]));
};

// Kya book ho raha hai: ek package, ya patient ke chune hue lab tests (daam server tay karta hai)
const MAX_TESTS = 10;
const TEST_PREP = "If a fasting test is included (like blood sugar or lipid profile), come on an empty stomach. Water is allowed.";
const resolveItem = async ({ packageId, testIds }) => {
  if (Array.isArray(testIds) && testIds.length) {
    const ids = [...new Set(testIds.map(String))];
    if (ids.length > MAX_TESTS) return { status: 400, message: `Choose up to ${MAX_TESTS} tests at a time` };
    if (!ids.every((id) => mongoose.isValidObjectId(id))) return { status: 400, message: "Invalid test" };
    const tests = await LabTest.find({ _id: { $in: ids }, isActive: true, price: { $gt: 0 } }).select("name price").lean();
    if (tests.length !== ids.length) return { status: 404, message: "Some of these tests are no longer offered. Please choose again." };
    return {
      kind: "tests",
      price: tests.reduce((s, t) => s + t.price, 0),
      labTests: tests.map((t) => ({ test: t._id, name: t.name, price: t.price })),
      snapshot: { name: tests.length === 1 ? tests[0].name : `Lab tests (${tests.length})`, tests: tests.map((t) => t.name), preparation: TEST_PREP, reportTime: "" },
    };
  }
  if (!mongoose.isValidObjectId(packageId)) return { status: 404, message: "Package not found" };
  const pkg = await HealthPackage.findOne({ _id: packageId, isActive: true }).lean();
  if (!pkg) return { status: 404, message: "This package is no longer offered" };
  return {
    kind: "package",
    price: pkg.price,
    pkg,
    snapshot: { name: pkg.name, tests: pkg.tests, preparation: pkg.preparation, reportTime: pkg.reportTime },
  };
};
exports.resolveItem = resolveItem;

// Booking se pehle aur payment ke baad dono baar yahi jaanch
const validateBooking = async ({ patientId, packageId, testIds, date, slot, memberId }) => {
  const item = await resolveItem({ packageId, testIds });
  if (item.message) return item;
  const who = await resolveMember(patientId, memberId);
  if (who.message) return who;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))) return { status: 400, message: "Please choose a date" };
  if (!dayInfo(date).ok) return { status: 400, message: `Please choose a date within the next ${WINDOW_DAYS} days` };
  if (!SLOTS.includes(slot)) return { status: 400, message: "Please choose a time slot" };
  if (!slotOpen(date, slot)) return { status: 400, message: "This slot has already started. Please choose a later slot." };
  const counts = await bookedCounts(date);
  if ((counts[slot] || 0) >= SLOT_CAPACITY) return { status: 409, message: "This slot is full. Please choose another time." };
  // Ek vyakti ka ek din mein ek hi check-up
  const dup = await PackageBooking.exists({
    patient: patientId,
    "forMember.member": who.memberId || null,
    date,
    status: { $in: ["booked", "sample_collected"] },
  });
  if (dup) {
    const whoText = who.snapshot ? `${who.snapshot.name} already has` : "You already have";
    return { status: 409, message: `${whoText} a check-up or test booked on this date.` };
  }
  return { item, who };
};

// POST /api/packages/precheck  (payment se pehle)
exports.precheck = async (req, res) => {
  try {
    const { packageId, testIds, date, slot, familyMemberId } = req.body || {};
    const v = await validateBooking({ patientId: req.user._id, packageId, testIds, date, slot, memberId: familyMemberId });
    if (v.message) return res.status(v.status).json({ message: v.message });
    res.json({ ok: true, amount: v.item.price });
  } catch (error) {
    sendError(res, error, "Could not check the booking");
  }
};

// POST /api/packages/book  (Razorpay payment ke baad)
exports.book = async (req, res) => {
  const { packageId, testIds, date, slot, familyMemberId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  try {
    // Daam yahin se (client ka bheja daam kabhi nahi)
    const item = await resolveItem({ packageId, testIds });
    if (item.message) {
      const r = razorpay_payment_id
        ? await issueRefund({ paymentId: razorpay_payment_id, reason: "other", note: item.message, patient: req.user._id })
        : { ok: false };
      throw fail(item.status, `${item.message}${r.ok ? " The payment will be refunded." : ""}`);
    }

    // 1) Paisa sach mein aaya, poora aaya, aur pehle use nahi hua
    try {
      await verifyPayment({
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
        expectedRupees: item.price,
      });
    } catch (e) {
      if (e.refundable) {
        const r = await issueRefund({ paymentId: razorpay_payment_id, reason: "other", note: e.message, patient: req.user._id });
        throw fail(400, `${e.message}. ${r.ok ? "The payment will be refunded." : `Contact support (Payment ID: ${razorpay_payment_id}).`}`);
      }
      throw e;
    }

    // 2) Payment ke beech slot bhar gaya / package band hua: poora paisa wapas
    const v = await validateBooking({ patientId: req.user._id, packageId, testIds, date, slot, memberId: familyMemberId });
    if (v.message) {
      const r = await issueRefund({
        paymentId: razorpay_payment_id,
        reason: "slot_unavailable",
        note: `Health check-up: ${v.message}`,
        patient: req.user._id,
        originalAmount: item.price,
      });
      return res.status(v.status).json({
        message: `${v.message} ${r.ok ? "Your payment will be refunded in 5–7 working days." : `Contact support (Payment ID: ${razorpay_payment_id}).`}`,
      });
    }

    const booking = await PackageBooking.create({
      patient: req.user._id,
      forMember: v.who.snapshot,
      kind: v.item.kind,
      package: v.item.pkg?._id,
      labTests: v.item.labTests,
      snapshot: v.item.snapshot,
      date,
      slot,
      amountPaid: v.item.price,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
    });
    res.status(201).json(booking);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "This payment was already used" });
    sendError(res, error, "Could not complete the booking");
  }
};

// GET /api/packages/bookings/mine
exports.myBookings = async (req, res) => {
  try {
    const list = await PackageBooking.find({ patient: req.user._id }).sort({ date: -1, slot: -1 }).limit(100).lean();
    res.json(list.map((b) => ({ ...b, slotLabel: slotLabel(b.slot), canCancel: canCancel(b) })));
  } catch (error) {
    sendError(res, error, "Could not load your check-ups");
  }
};

// Din se pehle tak cancel ho sakta hai (usi din lab taiyaari kar chuki hoti hai)
const canCancel = (b) => b.status === "booked" && b.date > S.getTodayStr();

// PUT /api/packages/bookings/:id/cancel  (patient, poora paisa wapas)
exports.cancelMine = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw fail(404, "Booking not found");
    const b = await PackageBooking.findOne({ _id: req.params.id, patient: req.user._id });
    if (!b) throw fail(404, "Booking not found");
    if (!canCancel(b)) {
      throw fail(400, b.status === "booked" ? "Check-ups can be cancelled until the day before. Please call the hospital." : "This booking cannot be cancelled");
    }
    // Pehle status badlo (do baar dabane par do refund na jaayein)
    const claimed = await PackageBooking.findOneAndUpdate(
      { _id: b._id, status: "booked" },
      { $set: { status: "cancelled", cancelledAt: new Date() } },
      { new: true }
    );
    if (!claimed) throw fail(409, "This booking was already updated");
    const r = await issueRefund({
      paymentId: b.razorpayPaymentId,
      reason: "patient_cancel",
      note: `Health check-up cancelled: ${b.snapshot?.name || ""}`,
      patient: req.user._id,
      originalAmount: b.amountPaid,
    });
    claimed.refundAmount = r.ok ? b.amountPaid : 0;
    claimed.refundId = r.refundId || undefined;
    await claimed.save();
    res.json({
      message: r.ok ? `Cancelled. ₹${b.amountPaid} will reach your account in 5–7 working days.` : "Cancelled. The refund could not start automatically, our team will process it.",
      booking: claimed,
    });
  } catch (error) {
    sendError(res, error, "Could not cancel the booking");
  }
};

// ---------- Staff: din ki bookings ----------
// GET /api/packages/bookings?date=YYYY-MM-DD
exports.dayBookings = async (req, res) => {
  try {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.date || "")) ? req.query.date : S.getTodayStr();
    const list = await PackageBooking.find({ date })
      .populate("patient", "name phone hospitalId age gender")
      .sort({ slot: 1, createdAt: 1 })
      .lean();
    res.json({ date, bookings: list.map((b) => ({ ...b, slotLabel: slotLabel(b.slot) })) });
  } catch (error) {
    sendError(res, error, "Could not load the bookings");
  }
};

const NEXT = { booked: ["sample_collected", "no_show"], sample_collected: ["completed"], no_show: ["booked"] };

// PUT /api/packages/bookings/:id/status  { status, note }
exports.setStatus = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw fail(404, "Booking not found");
    const { status } = req.body || {};
    const b = await PackageBooking.findById(req.params.id);
    if (!b) throw fail(404, "Booking not found");
    if (!(NEXT[b.status] || []).includes(status)) throw fail(400, `Cannot change from ${b.status} to ${status}`);
    b.status = status;
    b.handledBy = req.user._id;
    if (req.body.note !== undefined) b.staffNote = String(req.body.note || "").slice(0, 300);
    await b.save();
    res.json(b);
  } catch (error) {
    sendError(res, error, "Could not update the booking");
  }
};

// ---------- Admin: packages ----------
// GET /api/packages/admin/all
exports.adminList = async (req, res) => {
  try {
    const list = await HealthPackage.find({}).sort({ isActive: -1, order: 1, price: 1 }).lean();
    const sold = await PackageBooking.aggregate([
      { $match: { status: { $in: ACTIVE } } },
      { $group: { _id: "$package", n: { $sum: 1 }, revenue: { $sum: "$amountPaid" } } },
    ]);
    const map = Object.fromEntries(sold.map((s) => [String(s._id), s]));
    res.json(list.map((p) => ({ ...p, sold: map[String(p._id)]?.n || 0, revenue: map[String(p._id)]?.revenue || 0 })));
  } catch (error) {
    sendError(res, error, "Could not load packages");
  }
};

// POST /api/packages
exports.create = async (req, res) => {
  try {
    const p = await HealthPackage.create(cleanPackage(req.body));
    res.status(201).json(p);
  } catch (error) {
    sendError(res, error, "Could not save the package");
  }
};

// PUT /api/packages/:id  (daam badalne se purani bookings par asar nahi)
exports.update = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw fail(404, "Package not found");
    const data = cleanPackage(req.body);
    const $unset = data.mrp === undefined ? { mrp: 1 } : undefined;
    if ($unset) delete data.mrp;
    const p = await HealthPackage.findByIdAndUpdate(req.params.id, $unset ? { $set: data, $unset } : { $set: data }, {
      new: true,
      runValidators: true,
    });
    if (!p) throw fail(404, "Package not found");
    res.json(p);
  } catch (error) {
    sendError(res, error, "Could not update the package");
  }
};

// PATCH /api/packages/:id/active  { isActive }  (hataate nahi, purani bookings judi hain)
exports.setActive = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw fail(404, "Package not found");
    const p = await HealthPackage.findByIdAndUpdate(req.params.id, { $set: { isActive: req.body?.isActive === true } }, { new: true });
    if (!p) throw fail(404, "Package not found");
    res.json(p);
  } catch (error) {
    sendError(res, error, "Could not update the package");
  }
};

// ---------- Shuruaat ke packages (admin baad mein daam/jaanchein badal sakta hai ya chhupa sakta hai) ----------
const PREP = "10–12 hours fasting. Water is allowed.";
const SAMPLE_PACKAGES = [
  {
    name: "Basic Health Checkup",
    summary: "A quick yearly check for adults of any age",
    tests: ["Complete Blood Count (CBC)", "Blood Sugar (Fasting)", "Urine Routine", "Lipid Profile", "Doctor consultation"],
    price: 999, mrp: 1600, ageText: "18+", preparation: PREP, reportTime: "Reports in 24 hours", order: 1,
  },
  {
    name: "Full Body Checkup",
    summary: "Heart, liver, kidney, thyroid and diabetes in one visit",
    tests: [
      "Complete Blood Count (CBC)", "Blood Sugar (Fasting) and HbA1c", "Lipid Profile", "Liver Function Test (LFT)",
      "Kidney Function Test (KFT)", "Thyroid Profile (T3, T4, TSH)", "Vitamin D and B12", "Urine Routine",
      "ECG", "Chest X-ray", "Doctor consultation",
    ],
    price: 2499, mrp: 4800, ageText: "25+", preparation: PREP, reportTime: "Reports in 24–48 hours", popular: true, order: 2,
  },
  {
    name: "Senior Citizen Checkup",
    summary: "Detailed check for parents above 60",
    tests: [
      "Complete Blood Count (CBC)", "Blood Sugar and HbA1c", "Lipid Profile", "LFT and KFT", "Thyroid Profile",
      "Vitamin D and B12", "ECG", "2D Echo", "Chest X-ray", "Bone density (BMD)", "Eye check-up", "Doctor consultation",
    ],
    price: 3999, mrp: 7500, ageText: "60+", preparation: PREP, reportTime: "Reports in 48 hours", order: 3,
  },
  {
    name: "Women's Wellness",
    summary: "Hormones, anaemia, thyroid and bone health",
    tests: [
      "Complete Blood Count (CBC)", "Thyroid Profile", "Vitamin D and B12", "Iron Studies", "Blood Sugar (Fasting)",
      "Pap smear", "Breast examination", "Gynaecologist consultation",
    ],
    price: 2999, mrp: 5200, forGender: "female", ageText: "21+", preparation: PREP, reportTime: "Reports in 48 hours", order: 4,
  },
  {
    name: "Diabetes Care Checkup",
    summary: "For people with diabetes or a family history of it",
    tests: [
      "Blood Sugar (Fasting and after food)", "HbA1c", "Lipid Profile", "Kidney Function Test (KFT)",
      "Urine Microalbumin", "Eye check-up (retina)", "Foot check-up", "Doctor consultation",
    ],
    price: 1799, mrp: 3200, ageText: "30+", preparation: PREP, reportTime: "Reports in 24 hours", order: 5,
  },
  {
    name: "Heart Health Checkup",
    summary: "Blood pressure, cholesterol and heart function",
    tests: [
      "Lipid Profile", "Blood Sugar (Fasting)", "ECG", "2D Echo", "Chest X-ray", "Blood pressure check",
      "Cardiologist consultation",
    ],
    price: 3499, mrp: 6000, ageText: "35+", preparation: PREP, reportTime: "Reports in 24 hours", order: 6,
  },
  {
    name: "Thyroid Checkup",
    summary: "For tiredness, weight change or hair fall",
    tests: ["Thyroid Profile (T3, T4, TSH)", "Anti-TPO antibodies", "Complete Blood Count (CBC)", "Doctor consultation"],
    price: 899, mrp: 1500, preparation: "No fasting needed.", reportTime: "Reports in 24 hours", order: 7,
  },
];

// Database mein ek bhi package na ho to shuruaat ke packages daal do (ek hi baar).
// Admin package "hide" kare to wo hat-ta nahi, isliye ye dobara nahi chalega.
let seeding = null;
const seedIfEmpty = async () => {
  if (await HealthPackage.exists({})) return false;
  seeding =
    seeding ||
    (async () => {
      if (await HealthPackage.exists({})) return false;
      await HealthPackage.insertMany(SAMPLE_PACKAGES);
      return true;
    })().finally(() => (seeding = null));
  return seeding;
};
exports.seedIfEmpty = seedIfEmpty;

// POST /api/packages/admin/samples  (jo namoone ke packages abhi nahi hain, wo jodo)
exports.addSamples = async (req, res) => {
  try {
    const have = new Set((await HealthPackage.find({}).select("name").lean()).map((p) => p.name.toLowerCase()));
    const missing = SAMPLE_PACKAGES.filter((p) => !have.has(p.name.toLowerCase()));
    if (!missing.length) throw fail(409, "All sample packages are already added");
    const list = await HealthPackage.insertMany(missing);
    res.status(201).json(list);
  } catch (error) {
    sendError(res, error, "Could not add sample packages");
  }
};

exports._test = { SAMPLE_PACKAGES, SLOTS, SLOT_CAPACITY, cleanPackage, validateBooking, slotLabel, canCancel };
