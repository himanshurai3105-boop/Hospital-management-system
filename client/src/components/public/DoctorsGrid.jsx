import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { usePublicDoctors } from "../../utils/usePublicDoctors";
import { bookLink, tintFor, drName } from "../../utils/publicLinks";
import { dayRuns, doctorTimes } from "../../utils/doctorSchedule";
import Icon from "./Icon";
import { useLang } from "../../i18n/LangContext";

export const DoctorAvatar = ({ d, size }) => {
  const style = size ? { width: size, height: size } : undefined;
  if (d.profilePhoto) return <img className="pub-doc__avatar" src={d.profilePhoto} alt="" loading="lazy" style={style} />;
  const [, fg] = tintFor(d.specialization || d.name);
  const ini = drName(d.name).replace(/^Dr\.\s*/, "").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return <span className="pub-doc__avatar" style={{ background: fg, ...style }} aria-hidden="true">{ini}</span>;
};

// Ek doctor ka poora card: degree, designation, anubhav, din aur samay, fees
export const DoctorCard = ({ d }) => {
  const { user } = useAuth();
  const { t } = useLang();
  const [bg, fg] = tintFor(d.specialization || d.name);
  const days = dayRuns(d.availableDays, t);
  const times = doctorTimes(d);
  return (
    <article className="pub-doc" style={{ "--doc-bg": bg, "--doc-fg": fg }}>
      <div className="pub-doc__card">
        <div className="pub-doc__top">
          <DoctorAvatar d={d} />
          <div className="pub-doc__who">
            <h3>
              <Link to={`/doctors/${d._id}`} className="pub-doc__name">{drName(d.name)}</Link>
            </h3>
            {d.qualifications && <p className="pub-doc__quals">{d.qualifications}</p>}
            <span className="pub-doc__spec">{t(d.specialization || "General Medicine")}</span>
          </div>
          <Link to={`/doctors/${d._id}`} className="pub-doc__open" aria-label={t("View profile of {name}", { name: drName(d.name) })}>
            <Icon name="arrowRight" size={18} />
          </Link>
        </div>

        <dl className="pub-doc__facts">
          {d.designation && (
            <div>
              <dt><Icon name="stethoscope" size={16} /> {t("Designation")}</dt>
              <dd>{d.designation}</dd>
            </div>
          )}
          {d.experience ? (
            <div>
              <dt><Icon name="check" size={16} /> {t("Experience")}</dt>
              <dd>{t("{n}+ years", { n: d.experience })}</dd>
            </div>
          ) : null}
          {(days.length > 0 || times.length > 0) && (
            <div>
              <dt><Icon name="clock" size={16} /> {t("Availability")}</dt>
              <dd>
                {days.length > 0 && <span className="pub-doc__days">{days.join(", ")}</span>}
                {times.map((x) => (
                  <span key={x} className="pub-doc__time">{t(x)}</span>
                ))}
              </dd>
            </div>
          )}
        </dl>

        <p className="pub-doc__rating">
          {d.totalReviews > 0 ? (
            <>
              <span className="stars" aria-hidden="true">★</span>{" "}
              {d.totalReviews === 1
                ? t("{r} from 1 review", { r: d.avgRating })
                : t("{r} from {n} reviews", { r: d.avgRating, n: d.totalReviews })}
            </>
          ) : (
            t("New on CityCare")
          )}
          <span className="pub-doc__mode">
            {d.bookingType === "scheduled" ? t("By appointment") : t("Same-day token")}
          </span>
        </p>

        <div className="pub-doc__foot">
          <span className="pub-doc__fee">
            {d.fees ? <>₹{d.fees} <small>{t("fee")}</small></> : <small>{t("Fee at the counter")}</small>}
          </span>
          <Link
            to={bookLink(user, d.bookingType === "scheduled" ? "special" : "daily", d._id)}
            className="pub-btn pub-btn--primary pub-btn--sm pub-doc__book"
          >
            {t("Book appointment")}
          </Link>
        </div>
      </div>
    </article>
  );
};

// Sabse zyada rating aur experience wale doctor pehle.
// list = pehle se filter ki hui list (Doctors page), na do to saare doctors
const DoctorsGrid = ({ limit = 6, list }) => {
  const all = usePublicDoctors();
  const doctors = list ?? all;
  if (doctors === null) {
    return (
      <div className="pub-docs placeholder-glow">
        {[1, 2, 3].map((i) => (
          <div className="pub-doc pub-doc--ghost" key={i} />
        ))}
      </div>
    );
  }
  if (!doctors.length) return null;

  const shown = [...doctors]
    .sort((a, b) => (b.avgRating || 0) - (a.avgRating || 0) || (b.experience || 0) - (a.experience || 0))
    .slice(0, limit);

  return (
    <div className="pub-docs">
      {shown.map((d) => (
        <DoctorCard key={d._id} d={d} />
      ))}
    </div>
  );
};

export default DoctorsGrid;
