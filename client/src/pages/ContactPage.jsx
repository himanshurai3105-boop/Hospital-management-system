import { Link } from "react-router-dom";
import PublicNavbar from "../components/PublicNavbar";
import SiteFooter from "../components/SiteFooter";
import InquiryForm from "../components/InquiryForm";
import Tilt from "../components/Tilt";
import { HOSPITAL } from "../config/hospitalInfo";

const SOCIAL_LABELS = { facebook: "Facebook", twitter: "X", linkedin: "LinkedIn", instagram: "Instagram", youtube: "YouTube" };

const InfoCard = ({ icon, title, value, href }) => {
  const body = (
    <>
      <span className="contact-card__icon">{icon}</span>
      <h6>{title}</h6>
      <div className="contact-card__value">{value}</div>
    </>
  );
  return (
    <Tilt max={8}>
      {href ? (
        <a className="contact-card" href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
          {body}
        </a>
      ) : (
        <div className="contact-card">{body}</div>
      )}
    </Tilt>
  );
};

const ContactPage = () => {
  const socials = Object.entries(HOSPITAL.social).filter(([, url]) => url);

  const cards = [
    HOSPITAL.phone && { key: "phone", icon: "📞", title: "Phone", value: HOSPITAL.phone, href: `tel:${HOSPITAL.phone.replace(/\s/g, "")}` },
    HOSPITAL.whatsapp && { key: "wa", icon: "💬", title: "WhatsApp", value: `+${HOSPITAL.whatsapp}`, href: `https://wa.me/${HOSPITAL.whatsapp.replace(/\D/g, "")}` },
    HOSPITAL.email && { key: "mail", icon: "✉️", title: "Email", value: HOSPITAL.email, href: `mailto:${HOSPITAL.email}` },
  ].filter(Boolean);

  return (
    <>
      <PublicNavbar />

      <header className="page-head">
        <div className="container">
          <div className="crumbs small"><Link to="/">Home</Link> / Contact Us</div>
          <h1>Contact Us</h1>
          <p>We are here to help. Call, message or send us a note and we will get back to you.</p>
        </div>
      </header>

      <div className="container py-4 py-md-5">
        <div className="row g-4">
          <div className="col-lg-6">
            <h3 className="mb-3">Contact Information</h3>

            <div className="row g-3 mb-3">
              {cards.map((c) => (
                <div className="col-6" key={c.key}>
                  <InfoCard {...c} />
                </div>
              ))}
              {socials.length > 0 && (
                <div className="col-6">
                  <Tilt max={8}>
                    <div className="contact-card">
                      <span className="contact-card__icon">🌐</span>
                      <h6>Follow us</h6>
                      <div className="d-flex flex-wrap justify-content-center gap-1">
                        {socials.map(([k, url]) => (
                          <a key={k} className="social-pill" href={url} target="_blank" rel="noreferrer">
                            {SOCIAL_LABELS[k] || k}
                          </a>
                        ))}
                      </div>
                    </div>
                  </Tilt>
                </div>
              )}
            </div>

            {cards.length === 0 && socials.length === 0 && (
              <div className="alert alert-info small">
                Hospital ki contact details abhi set nahi hain. <code>client/src/config/hospitalInfo.js</code> mein bharo.
              </div>
            )}

            {HOSPITAL.address && (
              <div className="card shadow-sm p-3 mb-3">
                <h6 className="mb-1">📍 Address</h6>
                <p className="mb-0 text-muted" style={{ whiteSpace: "pre-line" }}>{HOSPITAL.address}</p>
              </div>
            )}

            <div className="card shadow-sm p-3 mb-3">
              <h6 className="mb-2">🕒 Timings</h6>
              {HOSPITAL.hours.map(([label, time]) => (
                <div key={label} className="d-flex justify-content-between gap-3 small py-1 border-bottom">
                  <span className="fw-semibold">{label}</span>
                  <span className="text-muted text-end">{time}</span>
                </div>
              ))}
            </div>

            {HOSPITAL.mapEmbedUrl && (
              <div className="card shadow-sm overflow-hidden" style={{ minHeight: "260px" }}>
                <iframe
                  title="Hospital location"
                  src={HOSPITAL.mapEmbedUrl}
                  width="100%"
                  height="260"
                  style={{ border: 0 }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            )}
          </div>

          <div className="col-lg-6">
            <InquiryForm source="contact" />
          </div>
        </div>
      </div>

      <SiteFooter />
    </>
  );
};

export default ContactPage;