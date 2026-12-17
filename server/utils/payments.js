const crypto = require("crypto");
const Razorpay = require("razorpay");

// Razorpay payment ko server par pakka karne ke helpers.
// Sirf signature check kaafi nahi: client koi bhi amount ka order bana sakta hai,
// isliye amount Razorpay se mangwa ke match karte hain, aur ek payment ek hi baar use hoti hai.

const fail = (status, message, extra = {}) => Object.assign(new Error(message), { status, ...extra });

const razorpay = () =>
  new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });

const isStr = (v) => typeof v === "string" && v.length > 0 && v.length < 100;

// Timing-safe signature check
const signatureOk = (orderId, paymentId, signature) => {
  if (![orderId, paymentId, signature].every(isStr)) return false;
  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || "")
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

// Kya ye payment pehle kisi record mein use ho chuki hai?
const paymentAlreadyUsed = async (paymentId, orderId) => {
  const models = ["Appointment", "MedicineOrder", "RoomBooking", "PharmacyDispense", "PackageBooking"]
    .map((n) => {
      try {
        return require(`../models/${n}`);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
  const or = [{ razorpayPaymentId: paymentId }];
  if (orderId) or.push({ razorpayOrderId: orderId });
  for (const M of models) {
    if (await M.exists({ $or: or })) return true;
  }
  return false;
};

/**
 * Signature + Razorpay se payment fetch + amount check + replay check.
 * expectedRupees: kam se kam itna paisa aana chahiye.
 * Return: { paymentId, amountRupees }
 * Throw: error.status; error.refundable = true ho to payment asli hai aur refund karna chahiye.
 */
const verifyPayment = async ({ orderId, paymentId, signature, expectedRupees }) => {
  if (!signatureOk(orderId, paymentId, signature)) throw fail(400, "Payment verification failed");

  if (await paymentAlreadyUsed(paymentId, orderId)) throw fail(409, "This payment was already used");

  let p;
  try {
    p = await razorpay().payments.fetch(paymentId);
  } catch (e) {
    console.error("Razorpay fetch failed:", e?.error?.description || e?.message || e);
    throw fail(502, `Could not confirm the payment with Razorpay. Contact support (Payment ID: ${paymentId}).`);
  }
  if (!["captured", "authorized"].includes(p.status) || p.order_id !== orderId) {
    throw fail(400, "Payment is not completed");
  }
  const needPaise = Math.round(Number(expectedRupees || 0) * 100);
  if (p.amount < needPaise) {
    throw fail(400, "Paid amount does not match the fee", { refundable: true });
  }
  return { paymentId, amountRupees: p.amount / 100 };
};

module.exports = { signatureOk, paymentAlreadyUsed, verifyPayment, fail };
