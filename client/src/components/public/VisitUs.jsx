import { useEffect, useState } from "react";
import { HOSPITAL } from "../../config/hospitalInfo";
import { telHref, fmtPhone } from "../../utils/publicLinks";
import { currentShift, coversAllDay } from "../../utils/openHours";
import Icon from "./Icon";
import { useLang } from "../../i18n/LangContext";

const query = encodeURIComponent([HOSPITAL.name, HOSPITAL.address].filter(Boolean).join(", "));
// Apna Google Maps embed link na ho to address se map bana lete hain (iske liye API key nahi chahiye)
const mapSrc = HOSPITAL.mapEmbedUrl || `https://maps.google.com/maps?q=${query}&z=15&output=embed`;
const directions = `https://www.google.com/maps/dir/?api=1&destination=${query}`;
const waNumber = (HOSPITAL.whatsapp || "").replace(/\D/g, "").replace(/^(?=\d{10}$)/, "91");
const ALL_DAY = coversAllDay(HOSPITAL.hours);

// Shift ke naam se icon
const shiftIcon = (label) => (/night/i.test(label) ? "moon" : /emerg/i.test(label) ? "alert" : "sun");

const VisitUs = () => {
  const { t } = useLang();
  // Har minute dobara dekho ki abhi kaunsi shift chal rahi hai
  const [now, setNow] = useState(() => currentShift(HOSPITAL.hours));
  useEffect(() => {
    const id = setInterval(() => setNow(currentShift(HOSPITAL.hours)), 60000);
    return () => clearInterval(id);
  }, []);

  const actions = [
    HOSPITAL.phone && { icon: "phone", label: t("Call"), value: fmtPhone(HOSPITAL.phone), href: telHref(HOSPITAL.phone) },
    waNumber && { icon: "chat", label: t("WhatsApp"), value: t("Chat with us"), href: `https://wa.me/${waNumber}`, external: true },
    HOSPITAL.email && { icon: "mail", label: t("Email"), value: HOSPITAL.email, href: `mailto:${HOSPITAL.email}` },
    { icon: "navigate", label: t("Directions"), value: t("Google Maps"), href: directions, external: true },
  ].filter(Boolean);

  return (
    <div className="pub-visit2">
      <div className="pub-visit2__info">
        <span className={`pub-visit2__status${now ? " is-open" : ""}`}>
          <i aria-hidden="true" />
          {now ? (ALL_DAY ? t("Open 24 hours · {shift} now", { shift: t(now) }) : t("Open now · {shift}", { shift: t(now) })) : t("OPD closed right now")}
        </span>
        <h2>{t("Visit us")}</h2>
        <p>{t("Walk in during OPD hours, or book a token first and come when your turn is close.")}</p>

        <ul className="pub-visit2__hours">
          {HOSPITAL.hours.map(([label, time]) => (
            <li key={label} className={now === label ? "is-now" : ""}>
              <span className="pub-visit2__hicon"><Icon name={shiftIcon(label)} size={18} /></span>
              <span className="pub-visit2__hlabel">
                {t(label)}
                {now === label && <em>{t("Now")}</em>}
              </span>
              <span className="pub-visit2__htime">{t(time)}</span>
            </li>
          ))}
        </ul>

        <div className="pub-visit2__actions">
          {actions.map((a) => (
            <a key={a.label} href={a.href} className="pub-visit2__act" {...(a.external ? { target: "_blank", rel: "noreferrer" } : {})}>
              <span className="pub-visit2__aicon"><Icon name={a.icon} size={18} /></span>
              <span>
                <small>{a.label}</small>
                <b>{a.value}</b>
              </span>
            </a>
          ))}
        </div>
      </div>

      <div className="pub-visit2__map">
        <iframe title={`${HOSPITAL.name} on the map`} src={mapSrc} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        {HOSPITAL.address && (
          <div className="pub-visit2__card">
            <span className="pub-visit2__pin"><Icon name="pin" size={20} /></span>
            <div>
              <b>{HOSPITAL.name}</b>
              <span>{t(HOSPITAL.address)}</span>
            </div>
            <a className="pub-btn pub-btn--primary pub-btn--sm" href={directions} target="_blank" rel="noreferrer">
              <Icon name="navigate" size={16} /> {t("Get directions")}
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

export default VisitUs;
