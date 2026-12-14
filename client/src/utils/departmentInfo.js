// Har specialization ka icon aur ek line ki jaankari (naam ke shabdon se milate hain)
const RULES = [
  [/cardio|heart/i, "heartPulse", "Heart, blood pressure and chest pain"],
  [/neuro|brain/i, "brain", "Brain, nerves, headaches and stroke"],
  [/ortho|bone|joint/i, "bone", "Bones, joints, fractures and back pain"],
  [/pa?ediat|child/i, "baby", "Care for babies, children and teens"],
  [/\bent\b|ear|nose|throat|otolaryng/i, "ear", "Ear, nose and throat problems"],
  [/derma|skin/i, "droplet", "Skin, hair and nail conditions"],
  [/gyn|obst|women/i, "female", "Women's health and pregnancy care"],
  [/onco|cancer/i, "ribbon", "Cancer diagnosis and treatment"],
  [/nephro|uro|kidney/i, "kidney", "Kidneys, urinary tract and bladder"],
  [/gastro|stomach|digest/i, "stomach", "Stomach, liver and digestion"],
  [/pulmo|lung|chest|respir/i, "lungs", "Lungs, asthma and breathing problems"],
  [/psych|mental/i, "smile", "Mental health, stress and sleep"],
  [/ophthal|eye/i, "eye", "Eyes and vision"],
  [/emergen/i, "ambulance", "Urgent care, any time of day"],
];

export const departmentInfo = (name) => {
  const hit = RULES.find(([rx]) => rx.test(name || ""));
  return hit ? { icon: hit[1], text: hit[2] } : { icon: "stethoscope", text: "Everyday illness, fever and check-ups" };
};

// Jab server se doctors na milein, tab bhi page khaali na dikhe
export const DEFAULT_DEPARTMENTS = [
  { name: "General Medicine", scheduled: 0 },
  { name: "Cardiology", scheduled: 1 },
  { name: "Orthopedics", scheduled: 1 },
  { name: "Pediatrics", scheduled: 0 },
  { name: "Gynecology", scheduled: 1 },
  { name: "Neurology", scheduled: 1 },
  { name: "ENT", scheduled: 0 },
  { name: "Dermatology", scheduled: 0 },
];
