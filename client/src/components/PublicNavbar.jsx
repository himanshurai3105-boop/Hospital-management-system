import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getHomeLink } from "../utils/homeRoute";
import { bookLink, telHref } from "../utils/publicLinks";
import { HOSPITAL } from "../config/hospitalInfo";
import "../styles/public.css";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/about", label: "About us" },
  { to: "/specialities", label: "Specialities" },
  { to: "/doctors", label: "Doctors" },
  { to: "/contact", label: "Contact" },
];

const emergencyHours = HOSPITAL.hours.find(([label]) => /emergency/i.test(label))?.[1];

export const Brand = () => (
  <Link to="/" className="pub-brand" aria-label={`${HOSPITAL.name} home`}>
    <img src="/favicon.svg" alt="" />
    <span>
      <b>{HOSPITAL.name}</b>
      {HOSPITAL.area && <small>{HOSPITAL.area}</small>}
    </span>
  </Link>
);

const PublicNavbar = () => {
  const { user, loading } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    // page badla to mobile menu band
    setLastPath(pathname);
    setOpen(false);
  }

  const actions = loading ? null : user ? (
    <Link className="pub-btn pub-btn--primary pub-btn--sm" to={getHomeLink(user)}>My dashboard</Link>
  ) : (
    <>
      <Link className="pub-nav__login" to="/login">Log in</Link>
      <Link className="pub-btn pub-btn--primary pub-btn--sm" to={bookLink(user)}>Book appointment</Link>
    </>
  );

  return (
    <>
      {HOSPITAL.phone && (
        <div className="pub-emergency">
          <div className="container">
            <span>
              Emergency? Call <a href={telHref(HOSPITAL.phone)}>{HOSPITAL.phone}</a>
            </span>
            {emergencyHours && <span className="pub-emergency__hours">Emergency OPD: {emergencyHours}</span>}
          </div>
        </div>
      )}
      <nav className="pub-nav" aria-label="Main">
        <div className="container">
          <div className="pub-nav__bar">
            <Brand />
            <div className="pub-nav__links">
              {LINKS.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.end}>{l.label}</NavLink>
              ))}
            </div>
            <div className="pub-nav__actions">{actions}</div>
            <button
              type="button"
              className="pub-nav__toggle"
              aria-expanded={open}
              aria-controls="pub-mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? "✕" : "☰"}
            </button>
          </div>
          <div id="pub-mobile-menu" className={`pub-nav__mobile${open ? " is-open" : ""}`}>
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end}>{l.label}</NavLink>
            ))}
            {!loading && !user && <NavLink to="/login">Log in</NavLink>}
            {!loading && (
              <Link className="pub-btn pub-btn--primary" to={user ? getHomeLink(user) : bookLink(user)}>
                {user ? "My dashboard" : "Book appointment"}
              </Link>
            )}
          </div>
        </div>
      </nav>
    </>
  );
};

export default PublicNavbar;
