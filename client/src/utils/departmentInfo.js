import HI from "../i18n/hi";

// Har specialization ka icon, ek line ki jaankari, aur search ke shabd
// (Hinglish + Hindi, taaki "pet dard" ya "दिल" likhne par bhi sahi doctor mile)
const RULES = [
  [/cardio|heart/i, "heartPulse", "Heart, blood pressure and chest pain", "dil hriday seene seena chest dard bp blood pressure dhadkan दिल हृदय सीना छाती बीपी धड़कन"],
  [/neuro|brain/i, "brain", "Brain, nerves, headaches and stroke", "dimag sir dard sardard nas lakwa chakkar mirgi दिमाग सिर सिरदर्द नस लकवा चक्कर मिर्गी"],
  [/ortho|bone|joint/i, "bone", "Bones, joints, fractures and back pain", "haddi jod ghutna kamar dard fracture moch हड्डी जोड़ घुटना कमर दर्द मोच"],
  [/pa?ediat|child/i, "baby", "Care for babies, children and teens", "bachcha bacha bachche baccha shishu बच्चा बच्चे शिशु"],
  [/\bent\b|ear|nose|throat|otolaryng/i, "ear", "Ear, nose and throat problems", "kaan naak gala khansi कान नाक गला"],
  [/derma|skin/i, "droplet", "Skin, hair and nail conditions", "twacha chamdi daane khujli baal pimple त्वचा चमड़ी दाने खुजली बाल"],
  [/gyn|obst|women/i, "female", "Women's health and pregnancy care", "mahila aurat garbh pregnancy periods mahwari महिला गर्भ प्रेगनेंसी माहवारी"],
  [/onco|cancer/i, "ribbon", "Cancer diagnosis and treatment", "cancer gaanth tumour कैंसर गांठ"],
  [/nephro|uro|kidney/i, "kidney", "Kidneys, urinary tract and bladder", "gurda kidney peshab pathri गुर्दा किडनी पेशाब पथरी"],
  [/gastro|stomach|digest/i, "stomach", "Stomach, liver and digestion", "pet dard pait gas acidity kabz liver jigar ulti dast पेट दर्द गैस एसिडिटी कब्ज लिवर उल्टी दस्त"],
  [/pulmo|lung|chest|respir/i, "lungs", "Lungs, asthma and breathing problems", "saans dama fefde khansi सांस दमा फेफड़े खांसी"],
  [/psych|mental/i, "smile", "Mental health, stress and sleep", "tanav chinta neend depression man तनाव चिंता नींद डिप्रेशन मन"],
  [/ophthal|eye/i, "eye", "Eyes and vision", "aankh nazar chashma आंख आँख नज़र चश्मा"],
  [/emergen/i, "ambulance", "Urgent care, any time of day", "turant emergency hadsa chot इमरजेंसी हादसा चोट"],
];

const GENERAL = {
  icon: "stethoscope",
  text: "Everyday illness, fever and check-ups",
  words: "bukhar bukhaar khansi jukam sardi kamzori checkup बुखार खांसी जुकाम सर्दी कमजोरी",
};

export const departmentInfo = (name) => {
  const hit = RULES.find(([rx]) => rx.test(name || ""));
  return hit ? { icon: hit[1], text: hit[2], words: hit[3] } : GENERAL;
};

// Search ke liye ek lambi line: naam, jaankari, Hindi naam/jaankari aur aam bolchaal ke shabd
export const departmentSearchText = (name) => {
  const info = departmentInfo(name);
  return [name, info.text, HI[name], HI[info.text], info.words].filter(Boolean).join(" ").toLowerCase();
};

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
