export const HOSPITAL = {
  name: "CityCare Hospital",
  phone: "9508984524",      // jaise "+91 98XXXXXXXX"
  whatsapp: "9508984524",   // country code ke saath, sirf digits, jaise "9198XXXXXXXX"
  ambulancePhone: "",       // ambulance ka alag number ho to yahan; khaali = upar wala phone
  email: "himanshu.rai3105@gmail.com",      // jaise "care@yourhospital.com"
  address: "Noida sector 15",    // poora pata
  mapEmbedUrl: "", // Google Maps > Share > Embed a map se "src" wala link
  hours: [
    ["Day OPD", "10:00 AM – 6:00 PM (lunch 1:30 – 2:30 PM)"],
    ["Emergency", "6:00 – 10:00 AM and 6:00 – 10:00 PM"],
    ["Night OPD", "10:00 PM – 6:00 AM"],
  ],
  social: { facebook: "", twitter: "", linkedin: "", instagram: "", youtube: "" },

  // ---- About Us page ke liye (khaali chhodoge to wo hissa nahi dikhega) ----
  area: "Noida",                 // header mein naam ke neeche, jaise "Noida"
  established: "",               // jaise "2012"
  beds: "",                      // jaise "120"
  accreditations: [],            // jaise ["NABH accredited", "ISO 9001:2015"]
  // ---- About page ka content (apne hospital ke hisaab se badal sakte ho) ----
  // Pehli line badi dikhti hai, baaki paragraph normal
  about: [
    "CityCare Hospital is a multi-speciality hospital in Noida Sector 15, caring for families from across Noida and the neighbouring sectors.",
    "Under one roof we bring together experienced doctors in general medicine and the major specialities, emergency care in every shift, intensive care, operation theatres, a diagnostic laboratory, an in-house pharmacy and rooms for patients who need to stay. Most of what a family needs, from a fever to a planned surgery, can be handled here without running between places.",
    "What patients notice first is how little time they spend waiting. Our OPD runs on a live token system: you book online, watch your place in the queue on your phone and come in when your turn is close. Specialists can be booked for a fixed date and time up to 15 days ahead, and every report, lab result and prescription stays in your account after the visit.",
  ],
  mission:
    "To give every patient timely, honest and affordable care, and to treat their time and trust with the same respect as their health.",
  vision:
    "To be the hospital families in Noida turn to first, known for good medicine, clear communication and care that does not keep people waiting.",
  // About page ki badi photo. Apne hospital ki photo client/public/photos/ mein rakh ke "/photos/building.jpg" likho
  aboutImage: "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=1200&q=75",
  // ---- Website ki photos: kaunsi photo kahan dikhti hai ----
  // Apni asli photos client/public/photos/ mein rakh ke yahan "/photos/naam.jpg" likh do.
  // Asli hospital, doctors aur staff ki photos sabse achhi lagti hain.
  photos: {
    hero: "https://images.unsplash.com/photo-1758691462954-e6fa5005474b?w=1800&q=70",      // Home ki sabse upar wali badi photo (doctor aur patient)
    banner: "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=1800&q=65",    // Andar ke pages (Doctors, Contact...) ke upar ki patti
    doctors: "https://images.unsplash.com/photo-1770836037220-8848299e6b42?w=1800&q=65",   // "Meet our doctors" ki patti (operation theatre)
    login: "https://images.unsplash.com/photo-1758691462321-9b6c98c40f7e?w=1400&q=70",     // Login / Signup page ki photo
    booking: [                                                                   // "Book what you need" ke bagal ki 2 photos
      { url: "https://images.unsplash.com/photo-1758691462321-9b6c98c40f7e?w=900&q=70", caption: "Doctor with an elderly patient" },
      { url: "https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=900&q=70", caption: "Intensive care unit" },
    ],
  },

  // ---- "Quality ka tareeka" (Home par gol photos) : [photo, ek line] ----
  // Wahi likho jo aapka hospital sach mein karta hai
  quality: [
    ["https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=500&q=70", "Regular rounds and close monitoring in the ICU"],
    ["https://images.unsplash.com/photo-1770836037220-8848299e6b42?w=500&q=70", "A safety checklist before every surgery"],
    ["https://images.unsplash.com/photo-1666214280391-8ff5bd3c0bf0?w=500&q=70", "Lab results checked before they reach you"],
    ["https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?w=500&q=70", "Medicines matched to every prescription"],
    ["https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=500&q=70", "Clean wards and infection control"],
  ],

  // ---- Home page ki photo gallery ----
  // Nayi photo jodni ho to bas ek line aur likho. Apni photo client/public/photos/ folder mein rakho
  // aur url mein "/photos/naam.jpg" likho. Pehli photo sabse badi dikhti hai.
  gallery: [
    { url: "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=1400&q=75", caption: "Reception and OPD waiting area" },
    { url: "https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=1000&q=75", caption: "Intensive care unit" },
    { url: "https://images.unsplash.com/photo-1770836037220-8848299e6b42?w=1000&q=70", caption: "Surgery in the operation theatre" },
    { url: "https://images.unsplash.com/photo-1758691462954-e6fa5005474b?w=1000&q=70", caption: "Consultation in the OPD" },
    { url: "https://images.unsplash.com/photo-1516549655169-df83a0774514?w=1000&q=75", caption: "Operation theatre" },
    { url: "https://images.unsplash.com/photo-1516574187841-cb9cc2ca948b?w=1000&q=75", caption: "Patient rooms" },
    { url: "https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?w=1000&q=75", caption: "In-house pharmacy" },
    { url: "https://images.unsplash.com/photo-1666214280391-8ff5bd3c0bf0?w=1000&q=75", caption: "Diagnostic and radiology centre" },
    { url: "https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=1000&q=75", caption: "Wards and nursing care" },
  ],

  // Facilities: [icon, naam, ek line]. Icons: ambulance monitor surgery flask pill bed phoneApp clock heart shield
  facilities: [
    ["ambulance", "Emergency care", "Emergency doctors on every shift and a direct line to the duty team."],
    ["monitor", "Intensive care", "Monitored ICU beds for patients who need close, continuous attention."],
    ["surgery", "Operation theatres", "Planned and emergency surgery, with care after the operation."],
    ["flask", "Diagnostic laboratory", "Blood tests and investigations, with results online in your account."],
    ["pill", "In-house pharmacy", "Collect the medicines on your prescription before you leave."],
    ["bed", "Rooms and wards", "General, private and ICU beds, allotted by your doctor and our bed desk."],
    ["clock", "Live OPD queue", "Book a token and wait at home instead of in the waiting hall."],
    ["phoneApp", "Digital records", "Reports and QR-verified prescriptions on your phone, any time."],
  ],
};