import { useEffect, useState } from "react";
import api from "../services/api";

// "Pay online and save ₹100": chhoot server batata hai (ONLINE_DISCOUNT). Niyam server jaisa hi:
// chhoot tabhi jab fees chhoot ki kam se kam doguni ho.
let cache = null;
let pending = null;

export const useOnlineDiscount = () => {
  const [d, setD] = useState(cache);
  useEffect(() => {
    if (cache !== null) return;
    let alive = true;
    pending = pending || api.get("/appointments/pricing").then((r) => (cache = Number(r.data?.onlineDiscount) || 0)).finally(() => (pending = null));
    pending.then((v) => alive && setD(v)).catch(() => alive && setD(0));
    return () => {
      alive = false;
    };
  }, []);
  return d ?? 0;
};

export const discountFor = (fees, discount) => (discount && (Number(fees) || 0) >= discount * 2 ? discount : 0);
export const onlineFee = (fees, discount) => Math.max(0, (Number(fees) || 0) - discountFor(fees, discount));

// Razorpay checkout kholo. onSuccess(response) ke baad resolve; band kiya to "dismissed"
export const payWithRazorpay = async ({ amount, description }) => {
  const { data } = await api.post("/payments/create-order", { amount });
  return new Promise((resolve, reject) => {
    if (!window.Razorpay) return reject(new Error("Payment could not load. Check your internet and try again."));
    const rzp = new window.Razorpay({
      key: data.keyId,
      amount: data.amount,
      currency: data.currency,
      name: "CityCare Hospital",
      description,
      order_id: data.orderId,
      handler: (response) => resolve(response),
      modal: { ondismiss: () => reject(Object.assign(new Error("Payment cancelled"), { dismissed: true })) },
      theme: { color: "#0b7f7a" },
    });
    rzp.on("payment.failed", () => reject(new Error("Payment failed")));
    rzp.open();
  });
};
