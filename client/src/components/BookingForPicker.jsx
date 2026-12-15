import { Link } from "react-router-dom";
import { useLang } from "../i18n/LangContext";
import { relationLabel } from "../utils/patientLabel";

// Booking kiske liye: khud ya ghar ka koi member
const BookingForPicker = ({ user, members, value, onChange, disabled }) => {
  const { t } = useLang();
  const opts = [{ id: "", label: `${user?.name || t("Myself")} (${t("You")})` }].concat(
    members.map((m) => ({ id: m._id, label: `${m.name} (${t(relationLabel(m.relation))})` }))
  );
  return (
    <div className="booking-for mb-3">
      <div className="booking-for__label">{t("Who is this appointment for?")}</div>
      <div className="hr-chips hr-chips--small mb-0" role="radiogroup" aria-label={t("Who is this appointment for?")}>
        {opts.map((o) => (
          <button
            type="button"
            key={o.id || "self"}
            role="radio"
            aria-checked={value === o.id}
            className={value === o.id ? "is-on" : ""}
            disabled={disabled}
            onClick={() => onChange(o.id)}
          >
            {o.label}
          </button>
        ))}
        <Link to="/patient/family" className="hr-chips__add">
          + {t("Add family member")}
        </Link>
      </div>
    </div>
  );
};

export default BookingForPicker;
