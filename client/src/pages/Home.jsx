import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PublicNavbar from "../components/PublicNavbar";
import SiteFooter from "../components/SiteFooter";
import Gallery from "../components/Gallery";
import Testimonials from "../components/Testimonials";
import LiveBoard from "../components/public/LiveBoard";
import Departments from "../components/public/Departments";
import DoctorsGrid from "../components/public/DoctorsGrid";
import VisitUs from "../components/public/VisitUs";
import PackageCard from "../components/public/PackageCard";
import Icon from "../components/public/Icon";
import { usePackages } from "../utils/usePackages";
import { useAuth } from "../context/AuthContext";
import { getHomeLink } from "../utils/homeRoute";
import { usePublicDoctors, groupDepartments } from "../utils/usePublicDoctors";
import { bookLink, telHref, ambulancePhone } from "../utils/publicLinks";
import { HOSPITAL } from "../config/hospitalInfo";
import { useLang } from "../i18n/LangContext";

// Ek visit asal mein in steps mein hota hai, isliye yahan number sahi hain
const STEPS = [
  { title: "Book and pay online", text: "Pick a doctor, then take a same-day token or a specialist slot. You see the fee before you pay." },
  { title: "Follow the queue live", text: "Your token and the number of people ahead update on your phone. Come in when your turn is close." },
  { title: "See your doctor", text: "Your doctor writes the diagnosis, medicines and any lab tests straight into your record." },
  { title: "Take everything home", text: "Download your prescription with a QR code, collect medicines at our pharmacy and get lab results online." },
];

// "What you can count on": ye sab website/system sach mein karta hai
const COUNT_ON = [
  { icon: "clock", title: "Less time in the waiting hall", points: ["Live token on your phone", "Come in when your turn is close"] },
  { icon: "receipt", title: "Clear fees, no surprises", points: ["Doctor's fee shown before you pay", "Online receipt for every payment"] },
  { icon: "file", title: "Your records stay with you", points: ["Reports and prescriptions in your account", "QR code on every prescription to verify it"] },
  { icon: "shield", title: "Refunds without chasing", points: ["Money back automatically if a slot is cancelled", "Cancel a check-up a day before for a full refund"] },
  { icon: "heart", title: "One account for the family", points: ["Book for parents, children or spouse", "Everyone's history in one health timeline"] },
  { icon: "ambulance", title: "Help at any hour", points: ["Emergency doctors on every shift", "One tap to call the ambulance"] },
];

// Aam takleefein: dabao to Doctors page usi search ke saath khulta hai
const QUICK = ["Fever", "Heart", "Child", "Skin", "Bones", "Eyes", "Stomach"];

// Hero mein search: doctor, vibhag ya takleef
const HeroSearch = () => {
  const { t } = useLang();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const go = (term) => navigate(term ? `/doctors?q=${encodeURIComponent(term)}` : "/doctors");
  return (
    <div className="pub-hsearch">
      <form
        className="pub-hsearch__box"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          go(q.trim());
        }}
      >
        <Icon name="stethoscope" size={20} />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("Search a doctor, speciality or problem")}
          aria-label={t("Search a doctor, speciality or problem")}
        />
        <button type="submit" className="pub-btn pub-btn--primary pub-btn--sm">{t("Search")}</button>
      </form>
      <div className="pub-hsearch__quick">
        <span>{t("Common:")}</span>
        {QUICK.map((w) => (
          <button key={w} type="button" onClick={() => go(t(w))}>{t(w)}</button>
        ))}
      </div>
    </div>
  );
};

const Home = () => {
  const { user, loading } = useAuth();
  const loggedIn = !loading && !!user;
  const doctors = usePublicDoctors();
  const packages = usePackages();
  const { t, lang } = useLang();
  const amb = ambulancePhone(HOSPITAL);
  const cheapest = packages?.length ? Math.min(...packages.map((p) => p.price)) : null;
  const topPackages = [...(packages || [])].sort((a, b) => Number(b.popular) - Number(a.popular) || a.order - b.order).slice(0, 3);
  const depts = groupDepartments(doctors);
  const years = /^\d{4}$/.test(HOSPITAL.established) ? new Date().getFullYear() - Number(HOSPITAL.established) : null;
  // Sirf sachchi ginti (asli data ya config se), banawati number nahi
  const highs = [
    doctors?.length ? { icon: "stethoscope", value: String(doctors.length), label: t("doctors you can book online") } : null,
    depts.length ? { icon: "heartPulse", value: String(depts.length), label: t("specialities under one roof") } : null,
    years && years > 0 ? { icon: "shield", value: t("{n} years", { n: years }), label: t("of caring for families") } : null,
    HOSPITAL.beds ? { icon: "bed", value: HOSPITAL.beds, label: t("beds") } : null,
    { icon: "ambulance", value: "24×7", label: t("emergency care and ambulance") },
    { icon: "file", value: t("Online"), label: t("reports and QR-verified prescriptions") },
  ].filter(Boolean).slice(0, 5);

  const gal = HOSPITAL.gallery || [];
  const P = HOSPITAL.photos || {};
  const heroImg = P.hero || gal[0]?.url || HOSPITAL.aboutImage;
  const bookPhotos = (P.booking || [gal[1], gal[3]]).filter(Boolean).slice(0, 2);
  const bookCards = [
    { to: bookLink(user, "daily"), icon: "clock", title: t("Same-day OPD token"), text: t("Pay online, watch the queue"), go: t("Get a token") },
    { to: bookLink(user, "special"), icon: "stethoscope", title: t("Specialist appointment"), text: t("Pick a date and a 30-minute slot"), go: t("Book a slot") },
    {
      to: "/health-packages",
      icon: "heartPulse",
      title: t("Health check-ups"),
      text: cheapest ? t("Packages from ₹{n}", { n: cheapest.toLocaleString("en-IN") }) : t("Full body and more"),
      go: t("See packages"),
    },
    {
      to: "/doctors",
      icon: "target",
      title: t("Find a doctor"),
      text: doctors?.length ? t("{n} doctors, timings and fees", { n: doctors.length }) : t("Timings and fees"),
      go: t("Search doctors"),
    },
    { to: loggedIn ? "/patient/health-records" : "/login", icon: "file", title: t("Reports and prescriptions"), text: t("Download any time"), go: t("Open my reports") },
    amb && { href: telHref(amb), icon: "ambulance", title: t("Call an ambulance"), text: t("24×7 emergency"), go: t("Call now") },
  ].filter(Boolean);

  return (
    <div className="pub">
      <PublicNavbar />

      <main>
        {/* ---------- Hero: headline + asli live token board ---------- */}
        <section className="pub-hero pub-hero--photo" style={heroImg ? { "--hero-img": `url("${heroImg}")` } : undefined}>
          <div className="container">
            <div className="row align-items-center g-4 g-lg-5">
              <div className="col-lg-7">
                <h1>{t("Trusted care for your family, without the long wait.")}</h1>
                <p className="pub-hero__lead">
                  {t("Experienced doctors across every major speciality and emergency care round the clock. Book online, follow your token live on your phone and come in when your turn is close.")}
                </p>
                <HeroSearch />
                <div className="pub-hero__ctas">
                  {loggedIn && user.role !== "patient" ? (
                    <Link to={getHomeLink(user)} className="pub-btn pub-btn--primary">{t("Go to my dashboard")}</Link>
                  ) : (
                    <>
                      <Link to={bookLink(user, "daily")} className="pub-btn pub-btn--primary">{t("Book an OPD token")}</Link>
                      <Link to={bookLink(user, "special")} className="pub-btn pub-btn--ghost">{t("Book a specialist")}</Link>
                    </>
                  )}
                </div>
                <div className="pub-hero__shifts">
                  {HOSPITAL.hours.map(([label, time]) => (
                    <div key={label}>
                      <b>{t(label)}</b>
                      {t(time)}
                    </div>
                  ))}
                </div>
              </div>
              <div className="col-lg-5">
                <LiveBoard />
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Booking: bayen hospital ki photos, dayen kya-kya book ho sakta hai ---------- */}
        <section className="pub-section pub-book">
          <div className="container">
            <div className={`pub-book__grid${bookPhotos.length ? "" : " pub-book__grid--solo"}`}>
              {bookPhotos.length > 0 && (
                <div className="pub-book__photos">
                  {bookPhotos.map((g) => (
                    <img key={g.url} src={g.url} alt={t(g.caption)} loading="lazy" />
                  ))}
                </div>
              )}
              <div>
                <div className="pub-head pub-head--left">
                  <h2>{t("Book what you need, online")}</h2>
                  <p>{t("Every visit starts here. Pay online and get your token or slot straight away.")}</p>
                </div>
                <div className="pub-bcards">
                  {bookCards.map((c) => {
                    const body = (
                      <>
                        <span className="pub-bcard__icon"><Icon name={c.icon} size={30} /></span>
                        <h3>{c.title}</h3>
                        <p>{c.text}</p>
                        <span className="pub-bcard__go">{c.go}</span>
                      </>
                    );
                    return c.href ? (
                      <a key={c.title} href={c.href} className="pub-bcard pub-bcard--amb">{body}</a>
                    ) : (
                      <Link key={c.title} to={c.to} className="pub-bcard">{body}</Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Khaas baatein: sirf sachchi ginti (asli data ya config se) ---------- */}
        <section className="pub-section pub-highs">
          <div className="container">
            <div className="pub-head">
              <h2>{t("Key highlights")}</h2>
            </div>
            <ul className="pub-highs__list">
              {highs.map((h) => (
                <li key={h.label}>
                  <span className="pub-highs__icon"><Icon name={h.icon} size={36} /></span>
                  <b>{h.value}</b>
                  <span>{h.label}</span>
                </li>
              ))}
            </ul>
            {HOSPITAL.accreditations?.length > 0 && (
              <div className="pub-highs__badges">
                {HOSPITAL.accreditations.map((x) => (
                  <span key={x}><Icon name="shield" size={16} /> {t(x)}</span>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ---------- Departments (asli doctors se) ---------- */}
        <section className="pub-section pub-section--tint">
          <div className="container">
            <div className="pub-head">
              <h2>{t("Specialities")}</h2>
              <p>{t("Choose a speciality to see its doctors and book a visit.")}</p>
            </div>
            <Departments />
          </div>
        </section>

        {/* ---------- Doctors ---------- */}
        {doctors?.length !== 0 && (
          <section className="pub-section">
            <div className="container">
              <div className="pub-docban" style={P.doctors ? { "--ban-img": `url("${P.doctors}")` } : undefined}>
                <h2>{t("Meet our doctors")}</h2>
                <p>
                  {doctors?.length && depts.length
                    ? t("{n} doctors across {m} specialities. See their degrees, OPD days and timings, then book in a minute.", { n: doctors.length, m: depts.length })
                    : t("See their degrees, OPD days and timings, then book in a minute.")}
                </p>
                <div className="pub-docban__ctas">
                  <Link to={bookLink(user, "special")} className="pub-btn pub-btn--primary">{t("Book an appointment")}</Link>
                  <Link to="/doctors" className="pub-btn pub-btn--onphoto">{t("See all doctors")}</Link>
                </div>
              </div>
              <DoctorsGrid limit={6} />
            </div>
          </section>
        )}

        {/* ---------- Health check-up packages ---------- */}
        {topPackages.length > 0 && (
          <section className="pub-section pub-section--tint">
            <div className="container">
              <div className="pub-head pub-head--row">
                <div>
                  <h2>{t("Health check-up packages")}</h2>
                  <p>{t("Book online and come in the morning. Reports arrive in your account.")}</p>
                </div>
                <Link to="/health-packages" className="pub-btn pub-btn--ghost pub-btn--sm">{t("See all packages")}</Link>
              </div>
              <div className="pub-pkgs">
                {topPackages.map((p) => <PackageCard key={p._id} p={p} compact />)}
              </div>
            </div>
          </section>
        )}

        {/* ---------- Kis baat par bharosa kar sakte hain (system ki asli khoobiyan) ---------- */}
        <section className="pub-count">
          <div className="container">
            <div className="pub-count__grid">
              <div className="pub-count__head">
                <h2>{t("What you can count on")}</h2>
                <p>{t("Built into how every visit works here, not just written on a wall.")}</p>
              </div>
              <div className="pub-notes">
                {[COUNT_ON.slice(0, 3), COUNT_ON.slice(3)].map((col, ci) => (
                  <div key={ci} className={`pub-notes__col${ci ? " pub-notes__col--down" : ""}`}>
                    <div className="pub-notes__track">
                      {[...col, ...col].map((c, i) => (
                        <article key={i} className="pub-note" aria-hidden={i >= col.length ? "true" : undefined}>
                          <span className="pub-note__icon"><Icon name={c.icon} size={18} /></span>
                          <div>
                            <h3>{t(c.title)}</h3>
                            <p>{c.points.map((x) => t(x)).join(lang === "hi" ? "। " : ". ")}{lang === "hi" ? "।" : "."}</p>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Visit kaise hota hai ---------- */}
        <section className={`pub-section${topPackages.length ? "" : " pt-0"}`}>
          <div className="container">
            <div className="pub-head">
              <h2>{t("How a visit works")}</h2>
              <p>{t("From booking to your prescription, without standing in a single line.")}</p>
            </div>
            <ol className="pub-steps list-unstyled mb-0">
              {STEPS.map((s, i) => (
                <li className="pub-step" key={s.title}>
                  <span className="pub-step__n">{i + 1}</span>
                  <h3>{t(s.title)}</h3>
                  <p>{t(s.text)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- Quality ka tareeka: gol photos ---------- */}
        {HOSPITAL.quality?.length > 0 && (
          <section className="pub-section pt-0">
            <div className="container">
              <div className="pub-head">
                <h2>{t("Our approach to quality")}</h2>
              </div>
              <ul className="pub-qual">
                {HOSPITAL.quality.map(([img, text]) => (
                  <li key={text}>
                    <img src={img} alt="" loading="lazy" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />
                    <span>{t(text)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* ---------- Facility ---------- */}
        <section className="pub-section pt-0">
          <div className="container">
            <div className="pub-head">
              <h2>{t("Inside the hospital")}</h2>
              <p>{t("OPD, intensive care, operation theatres, wards and a pharmacy in one building.")}</p>
            </div>
            <Gallery />
          </div>
        </section>

        <Testimonials />

        {/* ---------- Timings + address ---------- */}
        <section className="pub-section">
          <div className="container">
            <VisitUs />
          </div>
        </section>

        {/* ---------- Last CTA ---------- */}
        <section className="pub-section pt-0">
          <div className="container">
            <div className="pub-cta">
              <div>
                <h2>{loggedIn ? t("Your next visit is a few taps away.") : t("Create your account in a minute.")}</h2>
                <p>{loggedIn ? t("Book, track your queue and see your reports from your dashboard.") : t("Then book a token, follow the queue and keep every report in one place.")}</p>
              </div>
              <Link to={loggedIn ? getHomeLink(user) : "/signup"} className="pub-btn pub-btn--light">
                {loggedIn ? t("Go to my dashboard") : t("Create account")}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
};

export default Home;
