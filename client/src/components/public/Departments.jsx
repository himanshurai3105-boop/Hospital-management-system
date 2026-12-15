import { Link } from "react-router-dom";
import { usePublicDoctors, groupDepartments } from "../../utils/usePublicDoctors";
import { tintFor } from "../../utils/publicLinks";
import { departmentInfo, departmentSearchText, DEFAULT_DEPARTMENTS } from "../../utils/departmentInfo";
import Icon from "./Icon";
import { useLang } from "../../i18n/LangContext";

// query = Specialities page ka search (naam ya jaankari mein dhoondhta hai)
const Departments = ({ limit, query = "", onClear }) => {
  const doctors = usePublicDoctors();
  const { t } = useLang();
  const live = groupDepartments(doctors);
  // Server se doctors nahi mile to aam departments dikhao (bina doctor count ke)
  const list = live.length ? live : doctors === null ? [] : DEFAULT_DEPARTMENTS;
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matched = words.length
    ? list.filter((d) => {
        const hay = departmentSearchText(d.name);
        return words.every((w) => hay.includes(w));
      })
    : list;
  const shown = limit ? matched.slice(0, limit) : matched;

  if (doctors === null) {
    return (
      <div className="pub-depts placeholder-glow" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => (
          <div className="pub-dept pub-dept--skeleton" key={i}>
            <span className="placeholder rounded-3" style={{ width: 52, height: 52 }} />
            <span className="placeholder col-7 mt-3" />
            <span className="placeholder col-10 mt-2" />
          </div>
        ))}
      </div>
    );
  }

  if (!shown.length) {
    return (
      <div className="pub-empty">
        <span className="pub-empty__icon"><Icon name="stethoscope" size={28} /></span>
        <h2>{t('No speciality matches "{q}"', { q: query.trim() })}</h2>
        <p>{t("Try another word, like heart, skin, bones or child.")}</p>
        {onClear && <button type="button" className="pub-btn pub-btn--ghost" onClick={onClear}>{t("Show all specialities")}</button>}
      </div>
    );
  }

  return (
    <div className="pub-depts">
      {shown.map((d) => {
        const [bg, fg] = tintFor(d.name);
        const info = departmentInfo(d.name);
        const special = d.scheduled > 0;
        return (
          <Link
            key={d.name}
            to={`/doctors?speciality=${encodeURIComponent(d.name)}`}
            className="pub-dept"
            style={{ "--dept-bg": bg, "--dept-fg": fg }}
          >
            <span className="pub-dept__icon"><Icon name={info.icon} size={26} /></span>
            <h3>{t(d.name)}</h3>
            <p>{t(info.text)}</p>
            <span className="pub-dept__foot">
              <span className="pub-dept__type">{special ? t("By appointment") : t("Same-day token")}</span>
              {d.count ? <span>{d.count === 1 ? t("1 doctor") : t("{n} doctors", { n: d.count })}</span> : null}
              <span className="pub-dept__arrow"><Icon name="arrowRight" size={18} /></span>
            </span>
          </Link>
        );
      })}
    </div>
  );
};

export default Departments;
