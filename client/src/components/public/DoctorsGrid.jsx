import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { usePublicDoctors } from "../../utils/usePublicDoctors";
import { bookLink, tintFor, drName } from "../../utils/publicLinks";
import { HOSPITAL } from "../../config/hospitalInfo";
import Icon from "./Icon";
import { useLang } from "../../i18n/LangContext";

const SHIFT = { day: "Day OPD", night: "Night OPD", emergency: "Emergency" };

// Shift ke timings config ke "hours" se (label mein day/night/emergency dhoondh ke)
const shiftHours = (shift) => HOSPITAL.hours.find(([label]) => label.toLowerCase().includes(shift || "day"))?.[1];

const Avatar = ({ d }) => {
  if (d.profilePhoto) return <img className="pub-doc__avatar" src={d.profilePhoto} alt="" loading="lazy" />;
  const [, fg] = tintFor(d.specialization || d.name);
  const ini = drName(d.name).replace(/^Dr\.\s*/, "").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return <span className="pub-doc__avatar" style={{ background: fg }} aria-hidden="true">{ini}</span>;
};

// Sabse zyada rating aur experience wale doctor pehle.
// list = pehle se filter ki hui list (Doctors page), na do to saare doctors
const DoctorsGrid = ({ limit = 8, list }) => {
  const { user } = useAuth();
  const { t } = useLang();
  const all = usePublicDoctors();
  const doctors = list ?? all;
  if (doctors === null) return <div className="pub-docs placeholder-glow">{[1, 2, 3, 4].map((i) => <div className="pub-doc" key={i} style={{ height: 250 }} />)}</div>;
  if (!doctors.length) return null;

  const shown = [...doctors]
    .sort((a, b) => (b.avgRating || 0) - (a.avgRating || 0) || (b.experience || 0) - (a.experience || 0))
    .slice(0, limit);

  return (
    <div className="pub-docs">
      {shown.map((d) => {
        const [bg, fg] = tintFor(d.specialization || d.name);
        const hours = shiftHours(d.shiftType);
        return (
          <article className="pub-doc" key={d._id} style={{ "--doc-bg": bg, "--doc-fg": fg }}>
            <div className="pub-doc__card">
              <Avatar d={d} />
              <h3>{drName(d.name)}</h3>
              <span className="pub-doc__spec">{t(d.specialization || "General Medicine")}</span>
              <div className="pub-doc__meta">
                {d.experience ? <>{t("{n} years of experience", { n: d.experience })}<br /></> : null}
                {t(SHIFT[d.shiftType] || "OPD")}
                {d.bookingType === "scheduled" ? t(", by appointment") : t(", same-day token")}
                <br />
                {d.totalReviews > 0 ? (
                  <>
                    <span className="stars" aria-hidden="true">{"★".repeat(Math.round(d.avgRating))}</span>{" "}
                    {d.totalReviews === 1
                      ? t("{r} from 1 review", { r: d.avgRating })
                      : t("{r} from {n} reviews", { r: d.avgRating, n: d.totalReviews })}
                  </>
                ) : (
                  t("New on CityCare")
                )}
              </div>
              {hours && <div className="pub-doc__hours">🕒 {t(hours)}</div>}
              <div className="pub-doc__foot">
                <span className="pub-doc__fee">
                  ₹{d.fees ?? "-"} <small>{t("fee")}</small>
                </span>
                <Link className="pub-doc__book" to={bookLink(user, d.bookingType === "scheduled" ? "special" : "daily", d._id)}>
                  {t("Book now")}
                  <span className="pub-doc__arrow"><Icon name="arrowRight" size={18} /></span>
                </Link>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
};

export default DoctorsGrid;
