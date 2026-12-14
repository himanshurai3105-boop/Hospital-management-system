import { Link } from "react-router-dom";
import PublicNavbar from "../components/PublicNavbar";
import SiteFooter from "../components/SiteFooter";
import Gallery from "../components/Gallery";
import Testimonials from "../components/Testimonials";
import LiveBoard from "../components/public/LiveBoard";
import Departments from "../components/public/Departments";
import DoctorsGrid from "../components/public/DoctorsGrid";
import VisitUs from "../components/public/VisitUs";
import { useAuth } from "../context/AuthContext";
import { getHomeLink } from "../utils/homeRoute";
import { usePublicDoctors } from "../utils/usePublicDoctors";
import { bookLink } from "../utils/publicLinks";
import { HOSPITAL } from "../config/hospitalInfo";

// Ek visit asal mein in steps mein hota hai, isliye yahan number sahi hain
const STEPS = [
  { title: "Book and pay online", text: "Pick a doctor, then take a same-day token or a specialist slot. You see the fee before you pay." },
  { title: "Follow the queue live", text: "Your token and the number of people ahead update on your phone. Come in when your turn is close." },
  { title: "See your doctor", text: "Your doctor writes the diagnosis, medicines and any lab tests straight into your record." },
  { title: "Take everything home", text: "Download your prescription with a QR code, collect medicines at our pharmacy and get lab results online." },
];

const Home = () => {
  const { user, loading } = useAuth();
  const loggedIn = !loading && !!user;
  const doctors = usePublicDoctors();

  return (
    <div className="pub">
      <PublicNavbar />

      <main>
        {/* ---------- Hero: headline + asli live token board ---------- */}
        <section className="pub-hero">
          <div className="container">
            <div className="row align-items-center g-4 g-lg-5">
              <div className="col-lg-7">
                <h1>Trusted care for your family, without the long wait.</h1>
                <p className="pub-hero__lead">
                  Experienced doctors across every major speciality and emergency care round the clock. Book online, follow
                  your token live on your phone and come in when your turn is close.
                </p>
                <div className="pub-hero__ctas">
                  {loggedIn && user.role !== "patient" ? (
                    <Link to={getHomeLink(user)} className="pub-btn pub-btn--primary">Go to my dashboard</Link>
                  ) : (
                    <>
                      <Link to={bookLink(user, "daily")} className="pub-btn pub-btn--primary">Book an OPD token</Link>
                      <Link to={bookLink(user, "special")} className="pub-btn pub-btn--ghost">Book a specialist</Link>
                    </>
                  )}
                </div>
                <div className="pub-hero__shifts">
                  {HOSPITAL.hours.map(([label, time]) => (
                    <div key={label}>
                      <b>{label}</b>
                      {time}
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

        {/* ---------- Kya karna hai: 3 raaste ---------- */}
        <section className="pub-section pt-0" style={{ marginTop: -24 }}>
          <div className="container">
            <div className="pub-ways">
              <Link to={bookLink(user, "daily")} className="pub-way pub-way--main">
                <span className="pub-way__icon" aria-hidden="true">🎫</span>
                <h3>Same-day OPD token</h3>
                <p>General medicine, paediatrics, ENT and more. Pay online, get a token number and watch the queue.</p>
                <span className="pub-way__go">Get a token</span>
              </Link>
              <Link to={bookLink(user, "special")} className="pub-way">
                <span className="pub-way__icon" aria-hidden="true">📅</span>
                <h3>Specialist appointment</h3>
                <p>Cardiology, neurology, orthopaedics and other specialists. Choose a date and a 30-minute slot.</p>
                <span className="pub-way__go">Pick a slot</span>
              </Link>
              <Link to={loggedIn ? "/patient/reports" : "/login"} className="pub-way">
                <span className="pub-way__icon" aria-hidden="true">📄</span>
                <h3>Reports and prescriptions</h3>
                <p>Lab results, doctor's notes and QR-verified prescriptions from every visit, ready to download.</p>
                <span className="pub-way__go">Open my records</span>
              </Link>
            </div>
          </div>
        </section>

        {/* ---------- Visit kaise hota hai ---------- */}
        <section className="pub-section pt-0">
          <div className="container">
            <div className="pub-head">
              <h2>How a visit works</h2>
              <p>From booking to your prescription, without standing in a single line.</p>
            </div>
            <ol className="pub-steps list-unstyled mb-0">
              {STEPS.map((s, i) => (
                <li className="pub-step" key={s.title}>
                  <span className="pub-step__n">{i + 1}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- Departments (asli doctors se) ---------- */}
        <section className="pub-section pub-section--tint">
          <div className="container">
            <div className="pub-head">
              <h2>Specialities</h2>
              <p>Choose a speciality to see its doctors and book a visit.</p>
            </div>
            <Departments />
          </div>
        </section>

        {/* ---------- Doctors ---------- */}
        {doctors?.length !== 0 && (
          <section className="pub-section">
            <div className="container">
              <div className="pub-head pub-head--row">
                <div>
                  <h2>Meet our doctors</h2>
                  <p>Ratings come from patients after their appointment.</p>
                </div>
                <Link to="/doctors" className="pub-btn pub-btn--ghost pub-btn--sm">See all doctors</Link>
              </div>
              <DoctorsGrid limit={8} />
            </div>
          </section>
        )}

        {/* ---------- Facility ---------- */}
        <section className="pub-section pt-0">
          <div className="container">
            <div className="pub-head">
              <h2>Inside the hospital</h2>
              <p>OPD, intensive care, operation theatres, wards and a pharmacy in one building.</p>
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
                <h2>{loggedIn ? "Your next visit is a few taps away." : "Create your account in a minute."}</h2>
                <p>{loggedIn ? "Book, track your queue and see your reports from your dashboard." : "Then book a token, follow the queue and keep every report in one place."}</p>
              </div>
              <Link to={loggedIn ? getHomeLink(user) : "/signup"} className="pub-btn pub-btn--light">
                {loggedIn ? "Go to my dashboard" : "Create account"}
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
