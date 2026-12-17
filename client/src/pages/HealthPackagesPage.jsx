import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PublicNavbar from "../components/PublicNavbar";
import SiteFooter from "../components/SiteFooter";
import PackageCard from "../components/public/PackageCard";
import Icon from "../components/public/Icon";
import { usePackages } from "../utils/usePackages";
import { useLang } from "../i18n/LangContext";
import { HOSPITAL } from "../config/hospitalInfo";
import { telHref, fmtPhone, bookLink } from "../utils/publicLinks";
import { useAuth } from "../context/AuthContext";
import LabTestPicker from "../components/public/LabTestPicker";

const FILTERS = [
  ["all", "All packages"],
  ["female", "For women"],
  ["senior", "For parents (60+)"],
];

// Page par teen raaste: package, doctor appointment, doctor ki batayi jaanch (?for=doctor / ?for=tests)
const MODES = {
  pkg: {
    icon: "heartPulse",
    tab: "Health check-up package",
    sub: "Full body and age-wise packages",
    title: "Health check-up packages",
    lead: "Book online, come in the morning on an empty stomach, and get your reports in your account. Each package includes a doctor's review.",
    steps: ["Choose a package and a morning slot", "Pay online, for yourself or a family member", "Come in fasting, give samples in about 30 minutes", "Reports arrive in your Health Timeline"],
  },
  doctor: {
    icon: "stethoscope",
    tab: "Doctor appointment",
    sub: "Same-day token or a specialist slot",
    title: "Book a doctor appointment",
    lead: "See a doctor today with an OPD token, or pick a date and time with a specialist. You see the fee before you pay.",
    steps: ["Choose a doctor or speciality", "Pay online and get your token or slot", "Follow your turn live on your phone", "Get your prescription in your account"],
  },
  tests: {
    icon: "flask",
    tab: "Lab tests",
    sub: "Book a single test online or by phone",
    title: "Book a lab test",
    lead: "Choose the tests you need and a morning time. Pay online, or call us to book. Tests your doctor has already advised are in your account.",
    steps: ["Choose your tests and a morning slot", "Pay online, or call us to book", "Come in for your sample at that time", "Collect your reports from the lab"],
  },
};

const HealthPackagesPage = () => {
  const list = usePackages();
  const { t } = useLang();
  const { user } = useAuth();
  const [f, setF] = useState("all");
  const [params, setParams] = useSearchParams();
  const mode = MODES[params.get("for")] ? params.get("for") : "pkg";
  const M = MODES[mode];
  const setMode = (m) => setParams(m === "pkg" ? {} : { for: m }, { replace: true });
  const testsLink = user?.role === "patient" ? "/patient/checkups" : user ? null : `/login?next=${encodeURIComponent("/patient/checkups")}`;

  const shown = useMemo(() => {
    const l = list || [];
    if (f === "female") return l.filter((p) => p.forGender === "female");
    if (f === "senior") return l.filter((p) => /6\d|7\d|senior/i.test(`${p.ageText} ${p.name}`));
    return l;
  }, [list, f]);

  return (
    <div className="pub">
      <PublicNavbar />
      <header className="pub-pagehead">
        <div className="container">
          <div className="pub-crumbs"><Link to="/">{t("Home")}</Link> / {t("Health check-ups")}</div>
          <h1>{t(M.title)}</h1>
          <p>{t(M.lead)}</p>
        </div>
      </header>

      <main className="pub-section pt-4">
        <div className="container">
          <div className="pub-modes" role="tablist" aria-label={t("What would you like to book?")}>
            {Object.entries(MODES).map(([k, m]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={mode === k}
                className={`pub-mode${mode === k ? " is-on" : ""}`}
                onClick={() => setMode(k)}
              >
                <span className="pub-mode__icon"><Icon name={m.icon} size={22} /></span>
                <span>
                  <b>{t(m.tab)}</b>
                  <small>{t(m.sub)}</small>
                </span>
              </button>
            ))}
          </div>

          <ol className="pub-pkgsteps">
            {M.steps.map((x, i) => <li key={x}><b>{i + 1}</b>{t(x)}</li>)}
          </ol>

          {mode === "doctor" && (
            <div className="pub-optcards">
              <Link to={bookLink(user, "daily")} className="pub-optcard">
                <span className="pub-optcard__icon"><Icon name="clock" size={28} /></span>
                <h2>{t("Same-day OPD token")}</h2>
                <p>{t("See a doctor today. Your token number tells you when to come in.")}</p>
                <span className="pub-btn pub-btn--primary pub-btn--sm">{t("Get a token")}</span>
              </Link>
              <Link to={bookLink(user, "special")} className="pub-optcard">
                <span className="pub-optcard__icon"><Icon name="stethoscope" size={28} /></span>
                <h2>{t("Specialist appointment")}</h2>
                <p>{t("Pick a specialist, a date and a 30-minute slot, up to 15 days ahead.")}</p>
                <span className="pub-btn pub-btn--primary pub-btn--sm">{t("Book a slot")}</span>
              </Link>
              <Link to="/doctors" className="pub-optcard pub-optcard--plain">
                <span className="pub-optcard__icon"><Icon name="search" size={28} /></span>
                <h2>{t("Not sure which doctor?")}</h2>
                <p>{t("Search by problem, like fever, heart or skin, and see each doctor's days and timings.")}</p>
                <span className="pub-btn pub-btn--outline pub-btn--sm">{t("Find a doctor")}</span>
              </Link>
            </div>
          )}

          {mode === "tests" && <LabTestPicker />}

          {mode === "tests" && (
            <div className="pub-optcards mt-4">
              <div className="pub-optcard pub-optcard--plain">
                <span className="pub-optcard__icon"><Icon name="file" size={28} /></span>
                <h2>{t("Tests advised by your doctor?")}</h2>
                <p>{t("They are already in your account, with the date, how to prepare and the results.")}</p>
                {testsLink ? (
                  <Link to={testsLink} className="pub-btn pub-btn--primary pub-btn--sm">{t("See my scheduled tests")}</Link>
                ) : (
                  <small className="text-muted">{t("Log in with a patient account to see scheduled tests.")}</small>
                )}
              </div>
              <div className="pub-optcard pub-optcard--plain">
                <span className="pub-optcard__icon"><Icon name="stethoscope" size={28} /></span>
                <h2>{t("Not sure which test you need?")}</h2>
                <p>{t("A doctor can advise you, or a check-up package covers the common tests together at a lower price.")}</p>
                <span className="pub-optcard__row">
                  <button type="button" className="pub-btn pub-btn--primary pub-btn--sm" onClick={() => setMode("doctor")}>{t("Book a doctor")}</button>
                  <button type="button" className="pub-btn pub-btn--outline pub-btn--sm" onClick={() => setMode("pkg")}>{t("See packages")}</button>
                </span>
              </div>
            </div>
          )}

          {mode === "pkg" && list && list.length > 0 && (
            <div className="pub-chips mb-4" role="group" aria-label={t("Show")}>
              {FILTERS.map(([v, l]) => (
                <button key={v} type="button" className={f === v ? "is-on" : ""} aria-pressed={f === v} onClick={() => setF(v)}>
                  {t(l)}
                </button>
              ))}
            </div>
          )}

          {mode !== "pkg" ? null : list === null ? (
            <div className="pub-pkgs placeholder-glow">{[1, 2, 3].map((i) => <div key={i} className="pub-pkg pub-pkg--ghost" />)}</div>
          ) : shown.length === 0 ? (
            <div className="pub-empty">
              <span className="pub-empty__icon"><Icon name="flask" size={28} /></span>
              <h2>{list.length ? t("No package in this group") : t("Health packages will be listed here soon")}</h2>
              <p>{t("Call us to book a check-up or ask which tests you need. You can also book a doctor online.")}</p>
              <div className="pub-optcard__row justify-content-center">
                {HOSPITAL.phone && (
                  <a className="pub-btn pub-btn--primary" href={telHref(HOSPITAL.phone)}>{t("Call {phone}", { phone: fmtPhone(HOSPITAL.phone) })}</a>
                )}
                <button type="button" className="pub-btn pub-btn--outline" onClick={() => setMode("doctor")}>{t("Book a doctor appointment")}</button>
              </div>
            </div>
          ) : (
            <div className="pub-pkgs">
              {shown.map((p) => <PackageCard key={p._id} p={p} />)}
            </div>
          )}

          {mode === "pkg" && <p className="pub-note-line">
            {t("Prices include the doctor's review of your reports. Any extra test the doctor suggests is charged separately.")}
          </p>}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
};

export default HealthPackagesPage;
