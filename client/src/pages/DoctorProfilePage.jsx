import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import PublicNavbar from "../components/PublicNavbar";
import SiteFooter from "../components/SiteFooter";
import DoctorsGrid, { DoctorAvatar } from "../components/public/DoctorsGrid";
import Icon from "../components/public/Icon";
import { useAuth } from "../context/AuthContext";
import { useLang } from "../i18n/LangContext";
import { usePublicDoctors } from "../utils/usePublicDoctors";
import { bookLink, drName, tintFor, telHref, fmtPhone } from "../utils/publicLinks";
import { DAYS, doctorTimes } from "../utils/doctorSchedule";
import { HOSPITAL } from "../config/hospitalInfo";

const DoctorProfilePage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { t, lang } = useLang();
  const all = usePublicDoctors();
  // Kis id ka data aaya hai, uske saath rakhte hain (dusre doctor par jaate hi purana na dikhe)
  const [data, setData] = useState({ id: null, doctor: null, missing: false });

  useEffect(() => {
    let alive = true;
    api
      .get(`/doctors/${id}`)
      .then((r) => alive && setData({ id, doctor: r.data, missing: false }))
      .catch(() => alive && setData({ id, doctor: null, missing: true }));
    return () => {
      alive = false;
    };
  }, [id]);

  const ready = data.id === id;
  const d = ready ? data.doctor : null;
  const [bg, fg] = tintFor(d?.specialization || d?.name || "");
  const times = d ? doctorTimes(d) : [];
  const same = (all || []).filter((x) => d && x._id !== d._id && x.specialization === d.specialization);
  const fmtDate = (x) => new Date(x).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { month: "short", year: "numeric" });

  return (
    <div className="pub">
      <PublicNavbar />

      {!ready ? (
        <main className="pub-section"><div className="container"><div className="pub-dprof pub-dprof--ghost" /></div></main>
      ) : data.missing ? (
        <main className="pub-section">
          <div className="container">
            <div className="pub-empty">
              <span className="pub-empty__icon"><Icon name="stethoscope" size={28} /></span>
              <h2>{t("This doctor's profile is not available")}</h2>
              <p>{t("The doctor may no longer be taking appointments here.")}</p>
              <Link to="/doctors" className="pub-btn pub-btn--primary">{t("See all doctors")}</Link>
            </div>
          </div>
        </main>
      ) : (
        <main>
          <section className="pub-section pt-4" style={{ "--doc-bg": bg, "--doc-fg": fg }}>
            <div className="container">
              <div className="pub-crumbs mb-3">
                <Link to="/">{t("Home")}</Link> / <Link to="/doctors">{t("Doctors")}</Link> / {drName(d.name)}
              </div>

              <div className="pub-dprof">
                <div className="pub-dprof__main">
                  <DoctorAvatar d={d} size={140} />
                  <div className="pub-dprof__who">
                    <span className="pub-doc__spec">{t(d.specialization || "General Medicine")}</span>
                    <h1>{drName(d.name)}</h1>
                    {d.designation && <p className="pub-dprof__designation">{d.designation}</p>}
                    {d.qualifications && <p className="pub-dprof__quals">{d.qualifications}</p>}
                    <ul className="pub-dprof__chips">
                      {d.experience ? <li>{t("{n}+ years of experience", { n: d.experience })}</li> : null}
                      {d.totalReviews > 0 && (
                        <li>
                          <span className="stars">★</span> {t("{r} from {n} reviews", { r: d.avgRating, n: d.totalReviews })}
                        </li>
                      )}
                      {d.languages?.length > 0 && <li>{t("Speaks {langs}", { langs: d.languages.map((l) => t(l)).join(", ") })}</li>}
                    </ul>
                  </div>
                </div>

                <aside className="pub-dprof__book">
                  <div className="pub-dprof__fee">
                    {d.fees ? <>₹{d.fees} <small>{t("consultation fee")}</small></> : <small>{t("Fee at the counter")}</small>}
                  </div>
                  <p className="small mb-3">
                    {d.bookingType === "scheduled"
                      ? t("Pick a date and a 30-minute slot. Pay online to confirm.")
                      : t("Take a same-day token and follow the queue live on your phone.")}
                  </p>
                  <Link
                    to={bookLink(user, d.bookingType === "scheduled" ? "special" : "daily", d._id)}
                    className="pub-btn pub-btn--primary w-100 justify-content-center"
                  >
                    {t("Book appointment")}
                  </Link>
                  {HOSPITAL.phone && (
                    <a href={telHref(HOSPITAL.phone)} className="pub-btn pub-btn--ghost w-100 justify-content-center mt-2">
                      <Icon name="phone" size={16} /> {t("Call {phone}", { phone: fmtPhone(HOSPITAL.phone) })}
                    </a>
                  )}
                </aside>
              </div>

              <div className="pub-dprof__grid">
                <section className="pub-dprof__box">
                  <h2>{t("When to visit")}</h2>
                  <div className="pub-week" role="list">
                    {DAYS.map((day) => {
                      const on = d.availableDays?.length ? d.availableDays.includes(day) : null;
                      return (
                        <span key={day} role="listitem" className={on === null ? "" : on ? "is-on" : "is-off"}>
                          {t(day)}
                        </span>
                      );
                    })}
                  </div>
                  {times.length > 0 && (
                    <ul className="pub-dprof__times">
                      {times.map((x) => (
                        <li key={x}><Icon name="clock" size={16} /> {t(x)}</li>
                      ))}
                    </ul>
                  )}
                  <p className="small text-muted mb-0">
                    {d.bookingType === "scheduled" ? t("By appointment") : t("Same-day token")}.{" "}
                    {t("Timings can change on holidays. Please check while booking.")}
                  </p>
                </section>

                <section className="pub-dprof__box">
                  <h2>{t("About the doctor")}</h2>
                  {d.about ? (
                    <p className="pub-dprof__about">{d.about}</p>
                  ) : (
                    <p className="text-muted">
                      {t("{name} is a {spec} doctor at {hospital}.", {
                        name: drName(d.name),
                        spec: t(d.specialization || "General Medicine"),
                        hospital: HOSPITAL.name,
                      })}
                    </p>
                  )}
                </section>
              </div>

              {d.reviews?.length > 0 && (
                <section className="mt-4">
                  <h2 className="pub-dprof__h2">{t("What patients say")}</h2>
                  <div className="pub-dprof__reviews">
                    {d.reviews.map((r) => (
                      <figure key={r._id} className="pub-quote">
                        <div className="stars" aria-label={t("{n} out of 5", { n: r.rating })}>{"★".repeat(r.rating)}</div>
                        <blockquote>“{r.comment}”</blockquote>
                        <figcaption><b>{r.name}</b>{fmtDate(r.at)}</figcaption>
                      </figure>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </section>

          {same.length > 0 && (
            <section className="pub-section pub-section--tint">
              <div className="container">
                <div className="pub-head pub-head--row">
                  <div>
                    <h2>{t("More doctors in {spec}", { spec: t(d.specialization) })}</h2>
                  </div>
                  <Link to={`/doctors?speciality=${encodeURIComponent(d.specialization)}`} className="pub-btn pub-btn--ghost pub-btn--sm">
                    {t("See all")}
                  </Link>
                </div>
                <DoctorsGrid list={same} limit={3} />
              </div>
            </section>
          )}
        </main>
      )}

      <SiteFooter />
    </div>
  );
};

export default DoctorProfilePage;
