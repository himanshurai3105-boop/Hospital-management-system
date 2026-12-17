import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getHomeLink } from "../utils/homeRoute";
import { bookLink, ambulancePhone, telHref } from "../utils/publicLinks";
import { HOSPITAL } from "../config/hospitalInfo";
import "../styles/public.css";
import LangToggle from "../i18n/LangToggle";
import { useLang } from "../i18n/LangContext";
import Icon from "./public/Icon";
import { SpecialitiesMenu, BookingsMenu, MobileSpecialities, MobileBookings } from "./public/NavMenus";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/about", label: "About us" },
  { menu: "spec" },
  { menu: "book" },
  { to: "/health-packages", label: "Health check-ups" },
  { to: "/contact", label: "Contact us" },
];

// Andar ke pages ke upar wali patti (banner) ki photo
const BANNER = HOSPITAL.photos?.banner || HOSPITAL.gallery?.[0]?.url || HOSPITAL.aboutImage;
if (typeof document !== "undefined" && BANNER) document.documentElement.style.setProperty("--pub-banner", `url("${BANNER}")`);

const emergencyHours = HOSPITAL.hours.find(([label]) => /emergency/i.test(label))?.[1];

export const Brand = () => {
  const { t } = useLang();
  return (
    <Link to="/" className="pub-brand" aria-label={`${HOSPITAL.name} home`}>
      <img src="/logo.svg" alt="" />
      <span>
        <b>{HOSPITAL.name}</b>
        {HOSPITAL.area && <small>{t(HOSPITAL.area)}</small>}
      </span>
    </Link>
  );
};

// Upar ki line ka search: doctor, vibhag ya takleef -> Doctors page
const TopSearch = () => {
  const { t } = useLang();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  return (
    <form
      className="pub-top__search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        navigate(q.trim() ? `/doctors?q=${encodeURIComponent(q.trim())}` : "/doctors");
      }}
    >
      <Icon name="search" size={17} />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t("Search doctors")}
        aria-label={t("Search a doctor, speciality or problem")}
      />
    </form>
  );
};

const PublicNavbar = () => {
  const { user, loading } = useAuth();
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    // page badla to mobile menu band
    setLastPath(pathname);
    setOpen(false);
  }
  const amb = ambulancePhone(HOSPITAL);

  const actions = loading ? null : user ? (
    <Link className="pub-btn pub-btn--primary pub-btn--sm" to={getHomeLink(user)}>{t("My dashboard")}</Link>
  ) : (
    <>
      <Link className="pub-btn pub-btn--outline pub-btn--sm" to="/login">{t("Log in")}</Link>
      <Link className="pub-btn pub-btn--primary pub-btn--sm" to="/signup">{t("Sign up")}</Link>
    </>
  );

  const links = (mobile) =>
    LINKS.map((l) =>
      l.menu === "spec" ? (mobile ? <MobileSpecialities key="spec" /> : <SpecialitiesMenu key="spec" />)
      : l.menu === "book" ? (mobile ? <MobileBookings key="book" /> : <BookingsMenu key="book" />)
      : <NavLink key={l.to} to={l.to} end={l.end}>{t(l.label)}</NavLink>
    );

  return (
    <>
      {/* Mobile: patli laal patti (number, ambulance, bhasha). Desktop par ye sab upar ki line mein hai */}
      {HOSPITAL.phone && (
        <div className="pub-emergency">
          <div className="container">
            <span className="pub-emergency__left">
              <span>
                <span className="pub-emergency__label">{t("Emergency? Call")} </span>
                <a href={telHref(HOSPITAL.phone)}>
                  <span aria-hidden="true">📞 </span>
                  {HOSPITAL.phone}
                </a>
              </span>
              <a className="pub-amb" href={telHref(amb)}>
                <span aria-hidden="true">🚑</span> <span className="pub-amb__long">{t("Call an ambulance")}</span>
                <span className="pub-amb__short">{t("Ambulance")}</span>
              </a>
            </span>
            <span className="pub-emergency__right">
              {emergencyHours && <span className="pub-emergency__hours">{t("Emergency OPD:")} {t(emergencyHours)}</span>}
              <LangToggle className="lang-toggle--strip" />
            </span>
          </div>
        </div>
      )}

      {/* Desktop ki upar wali line: logo, search, ambulance, phone, bhasha, login */}
      <header className="pub-top">
        <div className="container">
          <Brand />
          <TopSearch />
          {amb && (
            <a className="pub-btn pub-btn--amb pub-btn--sm" href={telHref(amb)}>
              <Icon name="ambulance" size={18} />
              <span className="pub-top__long">{t("Book an ambulance")}</span>
              <span className="pub-top__short">{t("Ambulance")}</span>
            </a>
          )}
          {HOSPITAL.phone && (
            <a className="pub-top__call" href={telHref(HOSPITAL.phone)} title={`${t("Call us")}: ${HOSPITAL.phone}`} aria-label={`${t("Call us")}: ${HOSPITAL.phone}`}>
              <Icon name="phone" size={19} />
            </a>
          )}
          <div className="pub-nav__actions">{actions}</div>
        </div>
      </header>

      {/* Menu ki line (scroll karne par upar chipki rehti hai) */}
      <nav className="pub-nav" aria-label="Main">
        <div className="container">
          <div className="pub-nav__bar">
            <span className="pub-nav__mbrand"><Brand /></span>
            <div className="pub-nav__links">{links(false)}</div>
            <span className="pub-nav__lang"><LangToggle className="lang-toggle--top" /></span>
            <button
              type="button"
              className="pub-nav__toggle"
              aria-expanded={open}
              aria-controls="pub-mobile-menu"
              aria-label={open ? t("Close menu") : t("Open menu")}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? "✕" : "☰"}
            </button>
          </div>
          <div id="pub-mobile-menu" className={`pub-nav__mobile${open ? " is-open" : ""}`}>
            {links(true)}
            {!loading && !user && <NavLink to="/login">{t("Log in")}</NavLink>}
            {!loading && !user && <NavLink to="/signup">{t("Sign up")}</NavLink>}
            {!HOSPITAL.phone && <LangToggle className="lang-toggle--menu" />}
            {!loading && (
              <Link className="pub-btn pub-btn--primary" to={user ? getHomeLink(user) : bookLink(user)}>
                {user ? t("My dashboard") : t("Book appointment")}
              </Link>
            )}
          </div>
        </div>
      </nav>
    </>
  );
};

export default PublicNavbar;
