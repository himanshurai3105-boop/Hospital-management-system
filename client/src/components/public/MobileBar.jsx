import { NavLink, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useLang } from "../../i18n/LangContext";
import { HOSPITAL } from "../../config/hospitalInfo";
import { bookLink, ambulancePhone, telHref, waLink } from "../../utils/publicLinks";
import Icon from "./Icon";

// Mobile par neeche hamesha dikhne wala bar: ek angoothe se doctor, check-up, booking, ambulance, WhatsApp
const MobileBar = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const wa = waLink(HOSPITAL.whatsapp);
  const amb = ambulancePhone(HOSPITAL);
  return (
    <nav className="pub-mbar" aria-label={t("Quick actions")}>
      <NavLink to="/doctors" className="pub-mbar__item">
        <Icon name="stethoscope" size={20} />
        <span>{t("Doctors")}</span>
      </NavLink>
      <NavLink to="/health-packages" className="pub-mbar__item">
        <Icon name="flask" size={20} />
        <span>{t("Check-ups")}</span>
      </NavLink>
      <Link to={bookLink(user)} className="pub-mbar__item pub-mbar__book">
        <span className="pub-mbar__plus" aria-hidden="true">+</span>
        <span>{t("Book")}</span>
      </Link>
      {amb && (
        <a href={telHref(amb)} className="pub-mbar__item pub-mbar__amb">
          <Icon name="ambulance" size={20} />
          <span>{t("Ambulance")}</span>
        </a>
      )}
      {wa ? (
        <a href={wa} target="_blank" rel="noreferrer" className="pub-mbar__item">
          <Icon name="chat" size={20} />
          <span>{t("WhatsApp")}</span>
        </a>
      ) : (
        HOSPITAL.phone && (
          <a href={telHref(HOSPITAL.phone)} className="pub-mbar__item">
            <Icon name="phone" size={20} />
            <span>{t("Call")}</span>
          </a>
        )
      )}
    </nav>
  );
};

export default MobileBar;
