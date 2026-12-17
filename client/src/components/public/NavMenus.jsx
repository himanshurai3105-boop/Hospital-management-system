import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { usePublicDoctors, groupDepartments } from "../../utils/usePublicDoctors";
import { departmentInfo, departmentSearchText, DEFAULT_DEPARTMENTS } from "../../utils/departmentInfo";
import { bookLink, ambulancePhone, telHref, tintFor, drName, fmtPhone } from "../../utils/publicLinks";
import { dayRuns } from "../../utils/doctorSchedule";
import { usePackages } from "../../utils/usePackages";
import { HOSPITAL } from "../../config/hospitalInfo";
import { DoctorAvatar } from "./DoctorsGrid";
import Icon from "./Icon";
import { useLang } from "../../i18n/LangContext";

// Navbar ke dropdown (Heritage jaise): Specialities (saare departments + unke doctors) aur Bookings

const Chevron = () => (
  <svg className="pub-dd__chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const deptLink = (name) => `/doctors?speciality=${encodeURIComponent(name)}`;

// Departments + har department ke doctors (server se; na mile to aam list)
const useDepartments = () => {
  const doctors = usePublicDoctors();
  const live = groupDepartments(doctors);
  const list = (live.length ? live : doctors === null ? [] : DEFAULT_DEPARTMENTS)
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name));
  const byDept = {};
  for (const d of doctors || []) (byDept[d.specialization || "General Medicine"] ||= []).push(d);
  return { list, byDept, loading: doctors === null };
};

// Bookings menu ki cheezein (desktop aur mobile dono yahi use karte hain)
const useBookingItems = () => {
  const { user } = useAuth();
  const packages = usePackages();
  const { t } = useLang();
  const minPrice = packages?.length ? Math.min(...packages.map((p) => p.price)) : 0;
  const patient = user?.role === "patient";
  const amb = ambulancePhone(HOSPITAL);
  return [
    { to: bookLink(user, "daily"), icon: "clock", title: t("Book an OPD token"), text: t("Same-day visit. Come in when your number is near.") },
    { to: bookLink(user, "special"), icon: "stethoscope", title: t("Book a specialist"), text: t("Pick a date and time with a specialist") },
    {
      to: "/health-packages",
      icon: "heartPulse",
      title: t("Health check-ups"),
      text: minPrice ? t("Full body and age-wise packages from ₹{n}", { n: minPrice.toLocaleString("en-IN") }) : t("Full body and age-wise packages"),
    },
    { to: "/doctors", icon: "target", title: t("Find a doctor"), text: t("Search by name, speciality or problem") },
    {
      to: patient ? "/patient/health-records" : `/login?next=${encodeURIComponent("/patient/health-records")}`,
      icon: "file",
      title: t("Reports and prescriptions"),
      text: t("Download lab reports and prescriptions"),
    },
    amb && { href: telHref(amb), icon: "ambulance", title: t("Call an ambulance"), text: fmtPhone(amb), danger: true },
  ].filter(Boolean);
};

// Dropdown khulne/band hone ka logic: mouse se hover, touch/keyboard se click, Esc aur bahar click par band
const useDropdown = () => {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  const btn = useRef(null);
  const timer = useRef(null);
  const { pathname, search } = useLocation();
  const [lastUrl, setLastUrl] = useState(pathname + search);
  if (lastUrl !== pathname + search) {
    setLastUrl(pathname + search);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => wrap.current && !wrap.current.contains(e.target) && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const hover = (v) => (e) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(v), v ? 60 : 200);
  };

  const wrapProps = {
    ref: wrap,
    onPointerEnter: hover(true),
    onPointerLeave: hover(false),
    onKeyDown: (e) => {
      if (e.key === "Escape" && open) {
        setOpen(false);
        btn.current?.focus();
      }
    },
    onBlur: (e) => {
      if (!wrap.current?.contains(e.relatedTarget)) setOpen(false);
    },
  };
  const btnProps = {
    ref: btn,
    type: "button",
    "aria-expanded": open,
    onClick: () => {
      clearTimeout(timer.current);
      setOpen((o) => !o);
    },
  };
  return { open, wrapProps, btnProps, close: () => setOpen(false) };
};

// ---------- Desktop: Specialities ----------
export const SpecialitiesMenu = () => {
  const { t } = useLang();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { open, wrapProps, btnProps } = useDropdown();
  const { list, byDept, loading } = useDepartments();
  const [q, setQ] = useState("");
  const [active, setActive] = useState("");

  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = words.length ? list.filter((d) => words.every((w) => departmentSearchText(d.name).includes(w))) : list;
  const cur = shown.find((d) => d.name === active) || shown[0];
  const docs = cur ? byDept[cur.name] || [] : [];

  return (
    <div className="pub-dd pub-dd--wide" {...wrapProps}>
      <button
        {...btnProps}
        className={`pub-dd__btn${/^\/(specialities|doctors)/.test(pathname) ? " active" : ""}`}
        aria-controls="pub-mega-spec"
      >
        {t("Doctors & Departments")} <Chevron />
      </button>
      {open && (
        <div className="pub-mega" id="pub-mega-spec">
          <div className="pub-mega__main">
            <div className="pub-mega__head">
              <label className="pub-mega__search">
                <Icon name="stethoscope" size={18} />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && shown[0]) navigate(deptLink(shown[0].name));
                  }}
                  placeholder={t("Type a problem or speciality (heart, skin, child)")}
                  aria-label={t("Search specialities")}
                />
              </label>
              <span className="pub-mega__count">
                {loading ? "" : t("{n} specialities", { n: shown.length })}
              </span>
            </div>
            {shown.length ? (
              <ul className="pub-mega__list">
                {shown.map((d) => {
                  const [bg, fg] = tintFor(d.name);
                  return (
                    <li key={d.name}>
                      <Link
                        to={deptLink(d.name)}
                        className={`pub-mega__dept${cur?.name === d.name ? " is-cur" : ""}`}
                        style={{ "--dept-bg": bg, "--dept-fg": fg }}
                        onPointerEnter={() => setActive(d.name)}
                        onFocus={() => setActive(d.name)}
                      >
                        <span className="pub-mega__icon"><Icon name={departmentInfo(d.name).icon} size={18} /></span>
                        <span className="pub-mega__name">{t(d.name)}</span>
                        {d.count ? <span className="pub-mega__n">{d.count}</span> : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="pub-mega__empty">
                {loading ? t("Loading…") : t('No speciality matches "{q}"', { q: q.trim() })}
              </p>
            )}
            <div className="pub-mega__foot">
              <span className="pub-mega__links">
                <Link to="/doctors">{t("All doctors")}</Link>
                <Link to="/specialities">{t("All departments")}</Link>
              </span>
              <span>
                {t("Not sure which doctor?")}{" "}
                <Link to={bookLink(user, "daily")}>{t("Start with a General Medicine token")}</Link>
              </span>
            </div>
          </div>

          {cur && (
            <aside className="pub-mega__side" aria-live="polite">
              {(() => {
                const [bg, fg] = tintFor(cur.name);
                const info = departmentInfo(cur.name);
                return (
                  <>
                    <div className="pub-mega__sidehead" style={{ "--dept-bg": bg, "--dept-fg": fg }}>
                      <span className="pub-mega__icon pub-mega__icon--lg"><Icon name={info.icon} size={24} /></span>
                      <div>
                        <b>{t(cur.name)}</b>
                        <small>{t(info.text)}</small>
                      </div>
                    </div>
                    {docs.length ? (
                      <ul className="pub-mega__docs">
                        {docs.slice(0, 3).map((d) => {
                          const days = dayRuns(d.availableDays || [], t).join(", ");
                          return (
                            <li key={d._id}>
                              <Link to={`/doctors/${d._id}`}>
                                <DoctorAvatar d={d} size={40} />
                                <span>
                                  <b>{drName(d.name)}</b>
                                  <small>{d.designation || d.qualifications || (d.experience ? t("{n}+ years experience", { n: d.experience }) : t(d.specialization || ""))}</small>
                                  {days && <small className="pub-mega__days">{days}</small>}
                                </span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="pub-mega__nodoc">{t("Our doctors for this speciality will be listed here soon.")}</p>
                    )}
                    <Link to={deptLink(cur.name)} className="pub-btn pub-btn--primary pub-btn--sm pub-mega__cta">
                      {docs.length > 1 ? t("See all {n} doctors", { n: docs.length }) : t("See doctors and timings")}
                    </Link>
                  </>
                );
              })()}
            </aside>
          )}
        </div>
      )}
    </div>
  );
};

const BookingItem = ({ it, onClick }) => {
  const inner = (
    <>
      <span className="pub-bk__icon"><Icon name={it.icon} size={20} /></span>
      <span>
        <b>{it.title}</b>
        <small>{it.text}</small>
      </span>
    </>
  );
  const cls = `pub-bk${it.danger ? " pub-bk--danger" : ""}`;
  return it.href ? (
    <a href={it.href} className={cls} onClick={onClick}>{inner}</a>
  ) : (
    <Link to={it.to} className={cls} onClick={onClick}>{inner}</Link>
  );
};

// ---------- Desktop: Bookings ----------
export const BookingsMenu = () => {
  const { t } = useLang();
  const { open, wrapProps, btnProps, close } = useDropdown();
  const items = useBookingItems();
  return (
    <div className="pub-dd" {...wrapProps}>
      <button
        {...btnProps}
        className="pub-dd__btn"
        aria-controls="pub-mega-book"
      >
        {t("Bookings")} <Chevron />
      </button>
      {open && (
        <div className="pub-mega pub-mega--book" id="pub-mega-book">
          <div className="pub-bks">
            {items.map((it) => <BookingItem key={it.title} it={it} onClick={close} />)}
          </div>
        </div>
      )}
    </div>
  );
};

// ---------- Mobile menu: khulne wale hisse ----------
const MobileGroup = ({ label, active, children }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className={`pub-mgroup${open ? " is-open" : ""}`}>
      <button type="button" className={`pub-mgroup__btn${active ? " active" : ""}`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {label} <Chevron />
      </button>
      {open && <div className="pub-mgroup__body">{children}</div>}
    </div>
  );
};

export const MobileSpecialities = () => {
  const { t } = useLang();
  const { pathname } = useLocation();
  const { list } = useDepartments();
  return (
    <MobileGroup label={t("Doctors & Departments")} active={/^\/(specialities|doctors)/.test(pathname)}>
      <div className="pub-mgroup__grid">
        {list.map((d) => (
          <Link key={d.name} to={deptLink(d.name)} className="pub-mgroup__dept">
            <Icon name={departmentInfo(d.name).icon} size={16} />
            <span>{t(d.name)}</span>
          </Link>
        ))}
      </div>
      <div className="pub-mgroup__alls">
        <Link to="/doctors" className="pub-mgroup__all">{t("All doctors")}</Link>
        <Link to="/specialities" className="pub-mgroup__all">{t("All departments")}</Link>
      </div>
    </MobileGroup>
  );
};

export const MobileBookings = () => {
  const { t } = useLang();
  const items = useBookingItems();
  return (
    <MobileGroup label={t("Bookings")}>
      {items.map((it) => <BookingItem key={it.title} it={it} />)}
    </MobileGroup>
  );
};
