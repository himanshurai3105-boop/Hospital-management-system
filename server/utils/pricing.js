// Online payment par chhoot: "Pay online and save ₹100"
// ONLINE_DISCOUNT env se badal sakte ho (0 = koi chhoot nahi). Chhoot tabhi jab fees chhoot ki
// kam se kam doguni ho, taaki online fees kabhi bahut kam ya 0 na ho jaaye.
const raw = Number(process.env.ONLINE_DISCOUNT ?? 100);
const DISCOUNT = Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 0;

const onlineDiscount = (fees) => {
  const f = Number(fees) || 0;
  return DISCOUNT && f >= DISCOUNT * 2 ? DISCOUNT : 0;
};
const onlineFee = (fees) => Math.max(0, (Number(fees) || 0) - onlineDiscount(fees));

// Ek patient ki ek saath kitni "hospital par paisa dunga" bookings khuli reh sakti hain
const PAY_LATER_LIMIT = 2;

module.exports = { DISCOUNT, onlineDiscount, onlineFee, PAY_LATER_LIMIT };
