import { HOSPITAL } from "../../config/hospitalInfo";
import { telHref } from "../../utils/publicLinks";
import Icon from "./Icon";

const query = encodeURIComponent([HOSPITAL.name, HOSPITAL.address].filter(Boolean).join(", "));
// Apna Google Maps embed link na ho to address se map bana lete hain (iske liye API key nahi chahiye)
const mapSrc = HOSPITAL.mapEmbedUrl || `https://maps.google.com/maps?q=${query}&z=15&output=embed`;
const directions = `https://www.google.com/maps/dir/?api=1&destination=${query}`;
const waNumber = (HOSPITAL.whatsapp || "").replace(/\D/g, "").replace(/^(?=\d{10}$)/, "91");

const Row = ({ icon, href, children, external }) => {
  const inner = (
    <>
      <span className="pub-visit__icon"><Icon name={icon} size={18} /></span>
      <span>{children}</span>
    </>
  );
  return href ? (
    <a href={href} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>{inner}</a>
  ) : (
    <div>{inner}</div>
  );
};

const VisitUs = () => (
  <div className="pub-visit">
    <div className="pub-visit__info">
      <h2>Visit us</h2>
      <p className="mb-4">Walk in during OPD hours, or book a token first and come when your turn is close.</p>
      <table className="pub-hours">
        <tbody>
          {HOSPITAL.hours.map(([label, time]) => (
            <tr key={label}>
              <td>{label}</td>
              <td>{time}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="pub-visit__contact">
        {HOSPITAL.address && <Row icon="pin">{HOSPITAL.address}</Row>}
        {HOSPITAL.phone && <Row icon="phone" href={telHref(HOSPITAL.phone)}>{HOSPITAL.phone}</Row>}
        {waNumber && <Row icon="chat" href={`https://wa.me/${waNumber}`} external>Message us on WhatsApp</Row>}
        {HOSPITAL.email && <Row icon="mail" href={`mailto:${HOSPITAL.email}`}>{HOSPITAL.email}</Row>}
      </div>
    </div>
    <div className="pub-visit__map">
      <iframe title={`${HOSPITAL.name} on the map`} src={mapSrc} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      <a className="pub-btn pub-btn--primary pub-btn--sm pub-visit__dir" href={directions} target="_blank" rel="noreferrer">
        <Icon name="navigate" size={16} /> Get directions
      </a>
    </div>
  </div>
);

export default VisitUs;
