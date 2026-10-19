export const REFUND_REASON = {
  patient_cancel: "Cancelled by patient (25% deducted)",
  carried_over_cancel: "Cancelled after carry-over (full refund)",
  doctor_leave: "Doctor on leave",
  doctor_absent: "Doctor did not attend",
  stale_booking: "Not seen in time",
  doctor_switch_diff: "Doctor changed (fee difference)",
  slot_unavailable: "Slot no longer available",
  other: "Other",
};
export const fmtDateTime = (d) =>
  d ? new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-";