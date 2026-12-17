import { Link } from "react-router-dom";
import { HOSPITAL } from "../config/hospitalInfo";
import { Brand } from "./PublicNavbar";
import { telHref } from "../utils/publicLinks";
import { useLang } from "../i18n/LangContext";
import MobileBar from "./public/MobileBar";

const SOCIAL_LABELS = { facebook: "Facebook", twitter: "X", linkedin: "LinkedIn", instagram: "Instagram", youtube: "YouTube" };

const SiteFooter = () => {
  const { t } = useLang();
  const socials = Object.entries(HOSPITAL.social || {}).filter(([, url]) => url);
  return (
    <footer className="pub-footer">
      <div className="container">
        <div className="pub-footer__grid">
          <div className="pub-footer__brand">
            <Brand />
            <p>{t(HOSPITAL.about?.[0] || "Book OPD tokens and specialist appointments online, follow the queue live and keep every report in one place.")}</p>
          </div>
          <div>
            <h4>{t("Hospital")}</h4>
            <ul>
              <li><Link to="/about">{t("About us")}</Link></li>
              <li><Link to="/specialities">{t("Specialities")}</Link></li>
              <li><Link to="/doctors">{t("Find a doctor")}</Link></li>
              <li><Link to="/health-packages">{t("Health check-ups")}</Link></li>
              <li><Link to="/contact">{t("Contact")}</Link></li>
              <li><Link to="/faq">{t("FAQ")}</Link></li>
              <li><Link to="/queue-display">{t("Live OPD queue")}</Link></li>
            </ul>
          </div>
          <div>
            <h4>{t("For patients")}</h4>
            <ul>
              <li><Link to="/patient/book-appointment?type=daily">{t("Book an OPD token")}</Link></li>
              <li><Link to="/patient/book-appointment?type=special">{t("Book a specialist")}</Link></li>
              <li><Link to="/patient/reports">{t("Reports and prescriptions")}</Link></li>
              <li><Link to="/login">{t("Log in")}</Link></li>
            </ul>
          </div>
          <div>
            <h4>{t("Reach us")}</h4>
            {HOSPITAL.phone && (
              <a className="pub-footer__emergency" href={telHref(HOSPITAL.phone)}>{HOSPITAL.phone}</a>
            )}
            <ul>
              {HOSPITAL.email && <li><a href={`mailto:${HOSPITAL.email}`}>{HOSPITAL.email}</a></li>}
              {HOSPITAL.address && <li style={{ whiteSpace: "pre-line" }}>{t(HOSPITAL.address)}</li>}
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
          <span>© {new Date().getFullYear()} {HOSPITAL.name}. {t("All rights reserved.")}</span>
          <span>{t("In a medical emergency, call {phone} or go to the nearest emergency room.", { phone: HOSPITAL.phone || t("the hospital") })}</span>
        </div>
      </div>
      <MobileBar />
    </footer>
  );
};

export default SiteFooter;
