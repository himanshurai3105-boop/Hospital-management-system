import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import { followUpInfo, bookFollowUpLink, fmtDate } from "../../utils/followUp";
import { useAuth } from "../../context/AuthContext";
import Navbar from "../../components/Navbar";
import Tilt from "../../components/Tilt";
import { useLang } from "../../i18n/LangContext";

const TILES = [
  { to: "/patient/book-appointment?type=daily", icon: "🎫", title: "Daily Booking", text: "Same-day queue with a token", color: "blue" },
  { to: "/patient/book-appointment?type=special", icon: "📅", title: "Special Appointment", text: "Pick a specialist and a time", color: "purple" },
  { to: "/patient/my-queue", icon: "⏱️", title: "Live Queue", text: "Your position, right now", color: "teal" },
  { to: "/patient/history", icon: "🗂️", title: "Appointment History", text: "Past and upcoming visits", color: "slate" },
  { to: "/patient/reports", icon: "📝", title: "Reports", text: "Doctor and lab reports", color: "orange" },
  { to: "/patient/medicine-history", icon: "💊", title: "Medicines", text: "What was prescribed and collected", color: "green" },
  { to: "/patient/checkups", icon: "🧪", title: "Checkups", text: "Scheduled tests and results", color: "pink" },
  { to: "/patient/book-room", icon: "🛏️", title: "Rooms", text: "Room rates and free beds", color: "red" },
  { to: "/patient/health-records", icon: "📈", title: "Health Timeline", text: "Every visit, medicine and test in order", color: "teal" },
  { to: "/patient/family", icon: "👨‍👩‍👧", title: "My Family", text: "Book for parents, children and others", color: "purple" },
  { to: "/patient/refunds", icon: "💸", title: "Refunds", text: "Money returned to your account", color: "green" },
  { to: "/patient/health-packages", icon: "🩺", title: "Health Packages", text: "Full body and other check-ups", color: "orange" },
];

const PatientDashboard = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const [followUp, setFollowUp] = useState(null);

  // Sabse paas wala aane wala follow-up (agle 14 din mein)
  useEffect(() => {
    let alive = true;
    api
      .get("/reports/my")
      .then((res) => {
        const next = res.data
          .filter((r) => r.followUpDate)
          .map((r) => ({ r, info: followUpInfo(r.followUpDate) }))
          .filter((x) => x.info.upcoming && x.info.days <= 14)
          .sort((a, b) => a.info.days - b.info.days)[0];
        if (alive) setFollowUp(next || null);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5">
        <div className="hero mb-4">
          <h2>{t("Welcome, {name}", { name: user?.name || "" })}</h2>
          <p>{t("Book visits, follow your queue and see your reports, all in one place.")}</p>
        </div>

        {followUp && (
          <div className="alert alert-info d-flex align-items-center flex-wrap gap-2 shadow-sm">
            <span style={{ fontSize: "1.5rem" }}>📅</span>
            <div>
              <strong>
                {followUp.info.days === 0
                  ? t("Your follow-up is today")
                  : followUp.info.days === 1
                    ? t("Your follow-up is tomorrow")
                    : t("Follow-up in {n} days", { n: followUp.info.days })}
                {followUp.r.forMember?.name && ` (${followUp.r.forMember.name})`}
              </strong>
              <div className="small">
                {t("Dr. {doctor} asked you to come back on {date}.", { doctor: followUp.r.doctor?.name || "", date: fmtDate(followUp.r.followUpDate) })}
              </div>
            </div>
            <Link to={bookFollowUpLink(followUp.r.doctor, followUp.r.forMember?.member)} className="btn btn-success btn-sm ms-auto">
              {t("Book follow-up")}
            </Link>
          </div>
        )}

        <div className="row g-3 g-md-4">
          {TILES.map((tile) => (
            <div className="col-6 col-lg-3" key={tile.to}>
              <Tilt>
                <Link to={tile.to} className={`tile tile--${tile.color}`}>
                  <span className="tile__icon">{tile.icon}</span>
                  <h6 className="tile__title">{t(tile.title)}</h6>
                  <p className="tile__text">{t(tile.text)}</p>
                </Link>
              </Tilt>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};

export default PatientDashboard;