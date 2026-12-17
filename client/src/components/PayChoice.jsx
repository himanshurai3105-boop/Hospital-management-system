import { discountFor, onlineFee } from "../utils/pricing";

// Doctor booking: abhi online pay (chhoot ke saath) ya hospital counter par poori fees
const PayChoice = ({ fees = 0, discount = 0, value, onChange }) => {
  const off = discountFor(fees, discount);
  const opts = [
    {
      v: "online",
      title: off ? `Pay online now: ₹${onlineFee(fees, discount)}` : `Pay online now: ₹${fees}`,
      text: off ? `You save ₹${off}. Your booking is confirmed right away.` : "Your booking is confirmed right away.",
      tag: off ? `Save ₹${off}` : null,
    },
    {
      v: "cash",
      title: `Pay at the hospital: ₹${fees}`,
      text: "Book now and pay the full fee at reception (cash or UPI) before you see the doctor.",
    },
  ];
  return (
    <fieldset className="pay-choice mb-3">
      <legend className="form-label fw-semibold mb-2">How would you like to pay?</legend>
      {opts.map((o) => (
        <label key={o.v} className={`pay-choice__opt${value === o.v ? " is-on" : ""}`}>
          <input type="radio" name="payMode" value={o.v} checked={value === o.v} onChange={() => onChange(o.v)} />
          <span>
            <b>
              {o.title} {o.tag && <span className="pay-choice__tag">{o.tag}</span>}
            </b>
            <small>{o.text}</small>
          </span>
        </label>
      ))}
    </fieldset>
  );
};

export default PayChoice;
