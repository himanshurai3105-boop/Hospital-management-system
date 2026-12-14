import { Link } from "react-router-dom";
import { HOSPITAL } from "../config/hospitalInfo";
import { Brand } from "./PublicNavbar";
import { telHref } from "../utils/publicLinks";

const SOCIAL_LABELS = { facebook: "Facebook", twitter: "X", linkedin: "LinkedIn", instagram: "Instagram", youtube: "YouTube" };

const SiteFooter = () => {
  const socials = Object.entries(HOSPITAL.social || {}).filter(([, url]) => url);
  return (
    <footer className="pub-footer">
      <div className="container">
        <div className="pub-footer__grid">
          <div className="pub-footer__brand">
            <Brand />
            <p>{HOSPITAL.about?.[0] || "Book OPD tokens and specialist appointments online, follow the queue live and keep every report in one place."}</p>
          </div>
          <div>
            <h4>Hospital</h4>
            <ul>
              <li><Link to="/about">About us</Link></li>
              <li><Link to="/specialities">Specialities</Link></li>
              <li><Link to="/doctors">Find a doctor</Link></li>
              <li><Link to="/contact">Contact</Link></li>
              <li><Link to="/faq">FAQ</Link></li>
              <li><Link to="/queue-display">Live OPD queue</Link></li>
            </ul>
          </div>
          <div>
            <h4>For patients</h4>
            <ul>
              <li><Link to="/patient/book-appointment?type=daily">Book an OPD token</Link></li>
              <li><Link to="/patient/book-appointment?type=special">Book a specialist</Link></li>
              <li><Link to="/patient/reports">Reports and prescriptions</Link></li>
              <li><Link to="/login">Log in</Link></li>
            </ul>
          </div>
          <div>
            <h4>Reach us</h4>
            {HOSPITAL.phone && (
              <a className="pub-footer__emergency" href={telHref(HOSPITAL.phone)}>{HOSPITAL.phone}</a>
            )}
            <ul>
              {HOSPITAL.email && <li><a href={`mailto:${HOSPITAL.email}`}>{HOSPITAL.email}</a></li>}
              {HOSPITAL.address && <li style={{ whiteSpace: "pre-line" }}>{HOSPITAL.address}</li>}
              {socials.length > 0 && (
                <li>
                  {socials.map(([k, url], i) => (
                    <span key={k}>
                      {i > 0 && ", "}
                      <a href={url} target="_blank" rel="noreferrer">{SOCIAL_LABELS[k] || k}</a>
                    </span>
                  ))}
                </li>
              )}
            </ul>
          </div>
        </div>
        <div className="pub-footer__bottom">
          <span>© {new Date().getFullYear()} {HOSPITAL.name}. All rights reserved.</span>
          <span>In a medical emergency, call {HOSPITAL.phone || "the hospital"} or go to the nearest emergency room.</span>
        </div>
      </div>
    </footer>
  );
};

export default SiteFooter;
