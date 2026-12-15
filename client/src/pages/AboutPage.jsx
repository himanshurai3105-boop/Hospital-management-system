import { Link } from "react-router-dom";
import PublicNavbar from "../components/PublicNavbar";
import SiteFooter from "../components/SiteFooter";
import Testimonials from "../components/Testimonials";
import Departments from "../components/public/Departments";
import DoctorsGrid from "../components/public/DoctorsGrid";
import VisitUs from "../components/public/VisitUs";
import Icon from "../components/public/Icon";
import { useAuth } from "../context/AuthContext";
import { usePublicDoctors, groupDepartments } from "../utils/usePublicDoctors";
import { bookLink, telHref } from "../utils/publicLinks";
import { getHomeLink } from "../utils/homeRoute";
import { HOSPITAL } from "../config/hospitalInfo";
import { tiltHandlers } from "../utils/tilt";
import { useLang } from "../i18n/LangContext";

const aboutTilt = tiltHandlers(9);

// Ye sab website ke asli features hain, koi banaya hua daava nahi
const PROMISES = [
  {
    icon: "clock",
    title: "Your time is part of your care",
    text: "Daily OPD runs on live tokens, so you can wait at home and come in when your turn is close. Specialists see you at the time you booked.",
  },
  {
    icon: "receipt",
    title: "Clear fees, automatic refunds",
    text: "You see the doctor's fee before you pay. If a doctor goes on leave or cancels, the money goes back to your account without you asking.",
  },
  {
    icon: "shield",
    title: "Your records belong to you",
    text: "Reports, lab results and prescriptions stay in your account. Each prescription carries a QR code any chemist can scan to check it is genuine.",
  },
];

const AboutPage = () => {
  const { user, loading } = useAuth();
  const { t } = useLang();
  const loggedIn = !loading && !!user;
  const staff = loggedIn && user.role !== "patient";
  const doctors = usePublicDoctors();
  const depts = groupDepartments(doctors);
  const [lead, ...story] = HOSPITAL.about || [];

  // Sirf wahi numbers jo system se pakke pata hain (aur config mein bhare gaye)
  const facts = [
    doctors?.length ? [String(doctors.length), t("doctors you can book online")] : null,
    depts.length ? [String(depts.length), t("departments under one roof")] : null,
    HOSPITAL.established ? [HOSPITAL.established, t("the year we opened")] : null,
    HOSPITAL.beds ? [HOSPITAL.beds, t("beds")] : null,
    ["24×7", t("doctors on duty across day, night and emergency shifts")],
    [t("15 days"), t("ahead you can book a specialist")],
  ]
    .filter(Boolean)
    .slice(0, 4);

  return (
    <div className="pub">
      <PublicNavbar />

      {/* ---------- Hero: text + badi photo ---------- */}
      <header className="pub-about-hero">
        <div className="container">
          <div className="row align-items-center g-4 g-lg-5">
            <div className="col-lg-6">
              <div className="pub-crumbs"><Link to="/">{t("Home")}</Link> / {t("About us")}</div>
              <h1>{t("Caring for Noida, day and night.")}</h1>
              <p className="pub-about-hero__lead">{lead && t(lead)}</p>
              <div className="pub-hero__ctas">
                <Link to={staff ? getHomeLink(user) : bookLink(user, "daily")} className="pub-btn pub-btn--primary">
                  {staff ? t("Go to my dashboard") : t("Book an appointment")}
                </Link>
                <Link to="/contact" className="pub-btn pub-btn--ghost">{t("Contact us")}</Link>
              </div>
              {HOSPITAL.accreditations?.length > 0 && (
                <div className="pub-badges">
                  {HOSPITAL.accreditations.map((a) => <span key={a}>{t(a)}</span>)}
                </div>
              )}
            </div>
            <div className="col-lg-6">
              <div className="pub-about-photo" {...aboutTilt}>
                <div className="pub-about-photo__frame">
                <div className="pub-about-photo__img">
                  <img src={HOSPITAL.aboutImage} alt={`${HOSPITAL.name}`} onError={(e) => (e.currentTarget.style.display = "none")} />
                  <span className="pub-photo__glare" aria-hidden="true" />
                </div>
                {HOSPITAL.phone && (
                  <a className="pub-about-photo__card" href={telHref(HOSPITAL.phone)}>
                    <span className="pub-about-photo__icon"><Icon name="ambulance" size={22} /></span>
                    <span>
                      <small>{t("Emergency helpline")}</small>
                      <b>{HOSPITAL.phone}</b>
                    </span>
                  </a>
                )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main>
        {/* ---------- Kaun hain hum + numbers ---------- */}
        <section className="pub-section">
          <div className="container">
            <div className="pub-story">
              <div className="pub-story__text">
                <h2 className="pub-story__title">{t("Who we are")}</h2>
                {story.map((p) => <p key={p.slice(0, 24)}>{t(p)}</p>)}
              </div>
              <div className="pub-facts">
                {facts.map(([n, label]) => (
                  <div className="pub-fact" key={label}>
                    <strong>{n}</strong>
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Mission + vision ---------- */}
        {(HOSPITAL.mission || HOSPITAL.vision) && (
          <section className="pub-section pt-0">
            <div className="container">
              <div className="pub-mv">
                {HOSPITAL.mission && (
                  <div className="pub-mv__item pub-mv__item--dark">
                    <Icon name="target" size={30} />
                    <h2>{t("Our mission")}</h2>
                    <p>{t(HOSPITAL.mission)}</p>
                  </div>
                )}
                {HOSPITAL.vision && (
                  <div className="pub-mv__item">
                    <Icon name="eye" size={30} />
                    <h2>{t("Our vision")}</h2>
                    <p>{t(HOSPITAL.vision)}</p>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ---------- Facilities ---------- */}
        {HOSPITAL.facilities?.length > 0 && (
          <section className="pub-section pub-section--tint">
            <div className="container">
              <div className="pub-head">
                <h2>{t("Facilities and services")}</h2>
                <p>{t("From a routine check-up to an overnight stay, without leaving the building.")}</p>
              </div>
              <div className="pub-facilities">
                {HOSPITAL.facilities.map(([icon, title, text]) => (
                  <div className="pub-facility" key={title}>
                    <span className="pub-facility__icon"><Icon name={icon} size={24} /></span>
                    <h3>{t(title)}</h3>
                    <p>{t(text)}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ---------- Waade ---------- */}
        <section className="pub-section">
          <div className="container">
            <div className="pub-head">
              <h2>{t("What you can expect from us")}</h2>
              <p>{t("Three promises our whole system is built around.")}</p>
            </div>
            <div className="pub-promises">
              {PROMISES.map((p) => (
                <div className="pub-promise" key={p.title}>
                  <div className="pub-promise__icon"><Icon name={p.icon} size={24} /></div>
                  <h3>{t(p.title)}</h3>
                  <p>{t(p.text)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Doctors ---------- */}
        {doctors?.length !== 0 && (
          <section className="pub-section pub-section--tint">
            <div className="container">
              <div className="pub-head pub-head--row">
                <div>
                  <h2>{t("The doctors behind your care")}</h2>
                  <p>{t("Ratings come from patients after their appointment.")}</p>
                </div>
                <Link to="/doctors" className="pub-btn pub-btn--ghost pub-btn--sm">{t("See all doctors")}</Link>
              </div>
              <DoctorsGrid limit={4} />
            </div>
          </section>
        )}

        {/* ---------- Departments ---------- */}
        <section className="pub-section">
          <div className="container">
            <div className="pub-head">
              <h2>{t("Our specialities")}</h2>
              <p>{t("Select a speciality to see its doctors.")}</p>
            </div>
            <Departments />
          </div>
        </section>

        <Testimonials title={t("In our patients' words")} />

        <section className="pub-section">
          <div className="container">
            <VisitUs />
          </div>
        </section>

        <section className="pub-section pt-0">
          <div className="container">
            <div className="pub-cta">
              <div>
                <h2>{t("Need to see a doctor?")}</h2>
                <p>{t("Book a same-day token or a specialist slot in a couple of minutes.")}</p>
              </div>
              <Link to={staff ? getHomeLink(user) : bookLink(user, "daily")} className="pub-btn pub-btn--light">
                {staff ? t("Go to my dashboard") : t("Book an appointment")}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
};

export default AboutPage;
