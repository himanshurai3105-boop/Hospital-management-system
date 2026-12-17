import { Link } from "react-router-dom";
import PublicNavbar from "../components/PublicNavbar";
import SiteFooter from "../components/SiteFooter";
import InquiryForm from "../components/InquiryForm";
import VisitUs from "../components/public/VisitUs";
import Icon from "../components/public/Icon";
import { HOSPITAL } from "../config/hospitalInfo";
import { telHref, fmtPhone, waLink, ambulancePhone } from "../utils/publicLinks";
import { useLang } from "../i18n/LangContext";

const SOCIAL_LABELS = { facebook: "Facebook", twitter: "X", linkedin: "LinkedIn", instagram: "Instagram", youtube: "YouTube" };
const emergencyHours = HOSPITAL.hours.find(([label]) => /emergency/i.test(label))?.[1];

// Baat karne ke tareeke: har ek ka kaam alag, isliye alag button
const METHODS = [
  HOSPITAL.phone && {
    key: "call", icon: "phone", title: "Call the hospital", value: fmtPhone(HOSPITAL.phone),
    text: "Appointments, reports and general questions.", href: telHref(HOSPITAL.phone), action: "Call now",
  },
  HOSPITAL.whatsapp && {
    key: "wa", icon: "chat", title: "WhatsApp", value: fmtPhone(HOSPITAL.whatsapp),
    text: "Send a message, we reply during OPD hours.", href: waLink(HOSPITAL.whatsapp), action: "Open chat", external: true,
  },
  HOSPITAL.email && {
    key: "mail", icon: "mail", title: "Email", value: HOSPITAL.email,
    text: "For documents, bills and anything that is not urgent.", href: `mailto:${HOSPITAL.email}`, action: "Write an email",
  },
].filter(Boolean);

const ContactPage = () => {
  const { t } = useLang();
  const socials = Object.entries(HOSPITAL.social || {}).filter(([, url]) => url);

  return (
    <div className="pub">
      <PublicNavbar />

      <header className="pub-pagehead">
        <div className="container">
          <div className="pub-crumbs"><Link to="/">{t("Home")}</Link> / {t("Contact us")}</div>
          <h1>{t("We're here to help.")}</h1>
          <p>{t("Call, message or write to us. For a doctor's visit, the quickest way is to book online.")}</p>
        </div>
      </header>

      <main>
        {/* ---------- Baat karne ke tareeke ---------- */}
        <section className="pub-section pb-0">
          <div className="container">
            <div className="pub-contact-grid">
              {METHODS.map((m) => (
                <a key={m.key} className="pub-contact" href={m.href} {...(m.external ? { target: "_blank", rel: "noreferrer" } : {})}>
                  <span className="pub-contact__icon"><Icon name={m.icon} size={24} /></span>
                  <h2>{t(m.title)}</h2>
                  <b className={`pub-contact__value${m.key === "mail" ? " pub-contact__value--sm" : ""}`}>{m.value}</b>
                  <p>{t(m.text)}</p>
                  <span className="pub-contact__action">{t(m.action)} <Icon name="arrowRight" size={16} /></span>
                </a>
              ))}
              {HOSPITAL.phone && (
                <a className="pub-contact pub-contact--emergency" href={telHref(ambulancePhone(HOSPITAL))}>
                  <span className="pub-contact__icon"><Icon name="ambulance" size={24} /></span>
                  <h2>{t("Ambulance and emergency")}</h2>
                  <b className="pub-contact__value">{t("Call 112 or {phone}", { phone: fmtPhone(ambulancePhone(HOSPITAL)) })}</b>
                  <p>{emergencyHours ? `${t("Emergency OPD:")} ${t(emergencyHours)}. ` : ""}{t("Do not use the form below for emergencies.")}</p>
                  <span className="pub-contact__action">{t("Call an ambulance")} <Icon name="arrowRight" size={16} /></span>
                </a>
              )}
            </div>
          </div>
        </section>

        {/* ---------- Message form ---------- */}
        <section className="pub-section">
          <div className="container">
            <div className="row g-4 g-lg-5">
              <div className="col-lg-5">
                <div className="pub-contact-intro">
                  <h2>{t("Send us a message")}</h2>
                  <p>
                    {t("Ask about doctors, timings, bills, reports or anything else. Your message reaches our front desk team, and they reply on the phone number or email you give.")}
                  </p>
                  <ul className="pub-checks">
                    <li><Icon name="clock" size={18} /><span>{t("To see a doctor,")} <Link to="/patient/book-appointment?type=daily">{t("book a token online")}</Link> {t("instead of waiting for a reply.")}</span></li>
                    <li><Icon name="receipt" size={18} /><span>{t("Every message gets a reference number. Our front desk team reads it and replies by email, usually within one working day.")}</span></li>
                    <li><Icon name="shield" size={18} /><span>{t("Logged in? You can follow our reply under Help, My queries.")}</span></li>
                    <li><Icon name="file" size={18} /><span>{t("Quick answers about booking, refunds and reports are in the")} <Link to="/faq">{t("FAQ")}</Link>.</span></li>
                  </ul>
                  {socials.length > 0 && (
                    <div className="pub-socials">
                      <span>{t("Follow us")}</span>
                      {socials.map(([k, url]) => (
                        <a key={k} href={url} target="_blank" rel="noreferrer">{SOCIAL_LABELS[k] || k}</a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="col-lg-7">
                <InquiryForm source="contact" title={t("Your message")} subtitle={t("All fields are required.")} />
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Timings + map ---------- */}
        <section className="pub-section pt-0">
          <div className="container">
            <VisitUs />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
};

export default ContactPage;
