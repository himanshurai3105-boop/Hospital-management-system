export const FAQ_CATEGORIES = ["All", "Appointments", "Payments & Refunds", "Reports & Lab", "Pharmacy", "Account & Privacy"];

export const FAQS = [
  // ---------- Appointments ----------
  { cat: "Appointments", q: "How do I book an appointment?",
    a: "Create an account or log in, open Book Appointment and choose Daily Booking (same-day queue with a token) or Special Appointment (specialist doctors with a time slot). Pay the consultation fee online and your booking is confirmed." },
  { cat: "Appointments", q: "What is the difference between Daily Booking and Special Appointment?",
    a: "Daily Booking is a same-day queue: you get a token and your position updates live. Special Appointment lets you pick a date and a 30-minute slot between 9 AM and 7 PM, up to 15 days ahead. You can book for today too if the slot is at least 30 minutes away." },
  { cat: "Appointments", q: "What do Confirmed and Waiting mean in the daily queue?",
    a: "The first 20 patients of a doctor's day are Confirmed and the rest are on the Waiting list. Every time a patient is checked, everyone behind moves up one place. You can watch your position under Live Queue." },
  { cat: "Appointments", q: "What if the doctor cannot see me today?",
    a: "Your booking is carried to the next day and placed ahead of new bookings. You can keep it, or cancel it for a full 100% refund." },
  { cat: "Appointments", q: "Can I book more than one appointment on the same day?",
    a: "No. Only one appointment per patient per day is allowed." },
  { cat: "Appointments", q: "Can I change my doctor after booking a Daily Booking?",
    a: "Yes, from Live Queue use Change doctor. You can switch to a doctor of the same specialization whose fee is the same or lower, and any fee difference is refunded. You see your new position before you confirm." },

  // ---------- Payments & Refunds ----------
  { cat: "Payments & Refunds", q: "Which payment methods can I use?",
    a: "Payments are processed securely by Razorpay. You can pay with UPI, debit or credit card, net banking and wallets." },
  { cat: "Payments & Refunds", q: "How much refund do I get if I cancel?",
    a: "If you cancel a Daily Booking on the same day, 75% is refunded (25% is deducted). If the doctor could not see you and your booking was carried over, cancelling gives a 100% refund. If a doctor does not attend an appointment on its date, it is cancelled and refunded in full automatically." },
  { cat: "Payments & Refunds", q: "When will my refund reach me?",
    a: "Refunds go back to the original payment method, usually within 5 to 7 working days depending on your bank." },
  { cat: "Payments & Refunds", q: "Money was deducted but I do not see my booking. What now?",
    a: "If the slot was taken by someone else just before your payment completed, the payment is refunded automatically. If you see neither a booking nor a refund after 7 working days, send us a query below with your payment ID." },

  // ---------- Reports & Lab ----------
  { cat: "Reports & Lab", q: "Where can I see my reports?",
    a: "Open My Reports. You will find your doctor's report and your lab reports there. A lab test moves from Ordered to Sample collected to Result ready, and you can download the result as a PDF." },
  { cat: "Reports & Lab", q: "Who can see my lab results?",
    a: "You, the doctor who ordered the test, the hospital admin, and the lab technician of that test's category. Pharmacy staff cannot see lab results." },
  { cat: "Reports & Lab", q: "A value in my report is marked High or Low. Is it serious?",
    a: "High or Low only means the value is outside the usual reference range. It is not a diagnosis. Please discuss the report with your doctor." },

  // ---------- Pharmacy ----------
  { cat: "Pharmacy", q: "Can I order medicines on my own?",
    a: "No. Medicines are given only at the hospital pharmacy counter and only the ones your doctor prescribed. You can see what was prescribed under My Reports, and what you collected under Medicine History." },
  { cat: "Pharmacy", q: "How do I pay for my medicines?",
    a: "The pharmacist can take cash or an online payment at the counter after checking your prescription." },

  // ---------- Account & Privacy ----------
  { cat: "Account & Privacy", q: "I forgot my password. What should I do?",
    a: "Click Forgot password on the login page and enter your registered email. We will email you a link that works for 30 minutes. If the email does not arrive, check your spam folder or send us a query below.", },
  { cat: "Account & Privacy", q: "Is my medical data safe?",
    a: "Your records are visible only to the people who need them for your care. Lab report PDFs open only when you are logged in, and staff see only what their role requires." },
];