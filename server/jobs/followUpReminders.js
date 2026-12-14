const cron = require("node-cron");
const Report = require("../models/Report");
const S = require("../utils/slotTime");
const { notify, fmtDate } = require("../utils/notify");

// Doctor ne jo follow-up date di, usse ek din pehle (ya usi din) patient ko yaad dilana.
// Har ghante chalta hai, par message sirf subah 9 se raat 8 ke beech (IST) jaata hai.
const sendFollowUpReminders = async () => {
  try {
    const hour = Number(new Date().toLocaleString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hourCycle: "h23" }));
    if (hour < 9 || hour >= 20) return;

    const today = S.getTodayStr();
    const from = S.dayRange(today).start;
    const to = S.dayRange(S.addDays(today, 1)).end; // aaj + kal

    const due = await Report.find({ followUpDate: { $gte: from, $lt: to }, followUpReminded: { $ne: true } })
      .populate("doctor", "name")
      .select("patient doctor followUpDate")
      .limit(500);

    let sent = 0;
    for (const r of due) {
      // Atomic: do server instance hon to bhi ek hi message
      const claimed = await Report.updateOne({ _id: r._id, followUpReminded: { $ne: true } }, { $set: { followUpReminded: true } });
      if (!claimed.modifiedCount) continue;
      sent += 1;
      notify(r.patient, "follow_up_reminder", {
        doctor: r.doctor ? `Dr. ${r.doctor.name}` : "your doctor",
        date: fmtDate(r.followUpDate),
      });
    }
    if (sent) console.log(`📅 Follow-up reminders sent: ${sent}`);
  } catch (e) {
    console.error("Follow-up reminder job failed:", e.message);
  }
};

const startFollowUpReminders = () => {
  cron.schedule("10 * * * *", sendFollowUpReminders);
  console.log("✅ Follow-up reminder job scheduled (hourly, 9 AM - 8 PM IST)");
};

module.exports = { startFollowUpReminders, sendFollowUpReminders };
