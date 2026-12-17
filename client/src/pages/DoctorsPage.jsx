import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PublicNavbar from "../components/PublicNavbar";
import SiteFooter from "../components/SiteFooter";
import DoctorsGrid from "../components/public/DoctorsGrid";
import Icon from "../components/public/Icon";
import { usePublicDoctors, groupDepartments } from "../utils/usePublicDoctors";
import { departmentSearchText } from "../utils/departmentInfo";
import { telHref, fmtPhone } from "../utils/publicLinks";
import { HOSPITAL } from "../config/hospitalInfo";
import { useLang } from "../i18n/LangContext";

const SHIFTS = [
  ["all", "Any time"],
  ["day", "Day OPD"],
  ["night", "Night OPD"],
  ["emergency", "Emergency"],
];
const TYPES = [
  ["all", "All"],
  ["queue", "Same-day token"],
  ["scheduled", "By appointment"],
];

// Search mein naam, speciality aur uski jaankari ("heart", "bachche" jaise shabd) sab dekhte hain
const matches = (d, term) => {
  if (!term) return true;
  const hay = `${String(d.name || "").toLowerCase()} ${departmentSearchText(d.specialization)}`;
  return term
    .toLowerCase()
    .split(/\s+/)
    .every((w) => hay.includes(w));
};

const DoctorsPage = () => {
  const doctors = usePublicDoctors();
  const { t } = useLang();
  const [params, setParams] = useSearchParams();
  const speciality = params.get("speciality") || "all";
  const [term, setTerm] = useState(params.get("q") || ""); // Home ki search se aaya shabd
  const [shift, setShift] = useState("all");
  const [type, setType] = useState("all");

  const specialities = groupDepartments(doctors).map((d) => d.name).sort();

  const setSpeciality = (v) => {
    const next = new URLSearchParams(params);
    if (v === "all") next.delete("speciality");
    else next.set("speciality", v);
    setParams(next, { replace: true });
  };

  const filtered = useMemo(
    () =>
      (doctors || []).filter(
        (d) =>
          (speciality === "all" || d.specialization === speciality) &&
          (shift === "all" || (d.shiftType || "day") === shift) &&
          (type === "all" || d.bookingType === type) &&
          matches(d, term.trim())
      ),
    [doctors, speciality, shift, type, term]
  );

  const anyFilter = speciality !== "all" || shift !== "all" || type !== "all" || term.trim();
  const clear = () => {
    setTerm("");
    setShift("all");
    setType("all");
    setSpeciality("all");
  };

  return (
    <div className="pub">
      <PublicNavbar />

      <header className="pub-pagehead">
        <div className="container">
          <div className="pub-crumbs"><Link to="/">{t("Home")}</Link> / {t("Doctors")}</div>
          <h1>{t("Find a doctor")}</h1>
          <p>{t("Search by name, speciality or what you need help with, then book a same-day token or an appointment.")}</p>
        </div>
      </header>

      <main className="pub-section pt-4">
        <div className="container">
          {/* ---------- Search + filters ---------- */}
          <div className="pub-filters">
            <label className="pub-search">
              <Icon name="stethoscope" size={20} />
              <input
                type="search"
                placeholder={t("Search a doctor, speciality or problem (for example: heart, child, skin)")}
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                aria-label={t("Search doctors")}
              />
            </label>
            <select
              className="pub-select"
              value={specialities.includes(speciality) ? speciality : "all"}
              onChange={(e) => setSpeciality(e.target.value)}
              aria-label={t("Speciality")}
            >
              <option value="all">{t("All specialities")}</option>
              {specialities.map((s) => (
                <option key={s} value={s}>{t(s)}</option>
              ))}
            </select>
            <div className="pub-filters__row">
            <div className="pub-chips" role="group" aria-label={t("Timing")}>
              {SHIFTS.map(([v, label]) => (
                <button key={v} type="button" className={shift === v ? "is-on" : ""} aria-pressed={shift === v} onClick={() => setShift(v)}>
                  {t(label)}
                </button>
              ))}
            </div>
            <div className="pub-chips" role="group" aria-label={t("Booking type")}>
              {TYPES.map(([v, label]) => (
                <button key={v} type="button" className={type === v ? "is-on" : ""} aria-pressed={type === v} onClick={() => setType(v)}>
                  {t(label)}
                </button>
              ))}
            </div>
            </div>
          </div>

          {doctors !== null && (
            <div className="pub-results">
              <span>
                {filtered.length === doctors.length
                  ? doctors.length === 1
                    ? t("1 doctor")
                    : t("{n} doctors", { n: doctors.length })
                  : t("{a} of {b} doctors", { a: filtered.length, b: doctors.length })}
                {speciality !== "all" && <> {t("in")} <b>{t(speciality)}</b></>}
              </span>
              {anyFilter && (
                <button type="button" className="pub-link-btn" onClick={clear}>{t("Clear filters")}</button>
              )}
            </div>
          )}

          {doctors !== null && filtered.length === 0 ? (
            <div className="pub-empty">
              <span className="pub-empty__icon"><Icon name="stethoscope" size={28} /></span>
              <h2>{doctors.length ? t("No doctor matches these filters") : t("Doctor profiles will appear here soon")}</h2>
              <p>
                {doctors.length
                  ? t("Try another speciality or timing, or clear the filters.")
                  : t("Call us and our front desk will help you find the right doctor.")}
              </p>
              <div className="d-flex gap-2 justify-content-center flex-wrap">
                {anyFilter && doctors.length > 0 && (
                  <button type="button" className="pub-btn pub-btn--ghost" onClick={clear}>{t("Clear filters")}</button>
                )}
                {HOSPITAL.phone && (
                  <a className="pub-btn pub-btn--primary" href={telHref(HOSPITAL.phone)}>{t("Call {phone}", { phone: fmtPhone(HOSPITAL.phone) })}</a>
                )}
              </div>
            </div>
          ) : (
            <DoctorsGrid list={doctors === null ? null : filtered} limit={200} />
          )}

          <p className="pub-note-line">
            {t("Not sure which doctor to see?")} <Link to="/specialities">{t("Browse specialities")}</Link> {t("or")}{" "}
            <Link to="/contact">{t("ask our front desk")}</Link>.
          </p>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
};

export default DoctorsPage;
