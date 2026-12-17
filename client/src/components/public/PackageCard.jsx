import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useLang } from "../../i18n/LangContext";
import { offPct, packageBookLink } from "../../utils/usePackages";
import Icon from "./Icon";

// Ek health package ka card: naam, kiske liye, jaanchein, daam, book button
const PackageCard = ({ p, compact = false }) => {
  const { user } = useAuth();
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const off = offPct(p);
  const show = compact ? 4 : 6;
  const tests = open ? p.tests : p.tests.slice(0, show);
  const audience = [
    p.forGender === "female" ? t("For women") : p.forGender === "male" ? t("For men") : "",
    p.ageText ? t("Age {a}", { a: p.ageText }) : "",
  ].filter(Boolean);

  return (
    <article className={`pub-pkg${p.popular ? " pub-pkg--popular" : ""}`}>
      {p.popular && <span className="pub-pkg__ribbon">{t("Most booked")}</span>}
      <h3>{t(p.name)}</h3>
      {p.summary && <p className="pub-pkg__summary">{t(p.summary)}</p>}
      {audience.length > 0 && (
        <div className="pub-pkg__tags">
          {audience.map((a) => <span key={a}>{a}</span>)}
        </div>
      )}
      <div className="pub-pkg__count">{t("{n} tests included", { n: p.tests.length })}</div>
      <ul className="pub-pkg__tests">
        {tests.map((x) => (
          <li key={x}><Icon name="check" size={14} /> {t(x)}</li>
        ))}
      </ul>
      {p.tests.length > show && (
        <button type="button" className="pub-link-btn pub-pkg__more" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? t("Show less") : t("Show all {n} tests", { n: p.tests.length })}
        </button>
      )}
      {!compact && (p.preparation || p.reportTime) && (
        <ul className="pub-pkg__notes">
          {p.preparation && <li><Icon name="clock" size={14} /> {t(p.preparation)}</li>}
          {p.reportTime && <li><Icon name="file" size={14} /> {t(p.reportTime)}</li>}
        </ul>
      )}
      <div className="pub-pkg__foot">
        <div className="pub-pkg__price">
          <b>₹{p.price.toLocaleString("en-IN")}</b>
          {off > 0 && (
            <>
              <s>₹{p.mrp.toLocaleString("en-IN")}</s>
              <span className="pub-pkg__off">{t("{n}% off", { n: off })}</span>
            </>
          )}
        </div>
        <Link to={packageBookLink(user, p)} className="pub-btn pub-btn--primary pub-btn--sm">
          {t("Book now")}
        </Link>
      </div>
    </article>
  );
};

export default PackageCard;
