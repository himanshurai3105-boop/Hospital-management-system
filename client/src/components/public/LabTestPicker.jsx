import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useLabTests } from "../../utils/useLabTests";
import { telHref, fmtPhone } from "../../utils/publicLinks";
import { HOSPITAL } from "../../config/hospitalInfo";
import { useLang } from "../../i18n/LangContext";
import Icon from "./Icon";

const MAX = 10;

// Check-ups page: lab tests chuno, phir online book karo ya call karo
const LabTestPicker = () => {
  const data = useLabTests();
  const { user } = useAuth();
  const { t } = useLang();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [picked, setPicked] = useState([]);

  const tests = useMemo(() => data?.tests || [], [data]);
  const cats = Object.entries(data?.categories || {}).filter(([k]) => tests.some((x) => x.category === k));
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = tests.filter(
    (x) => (cat === "all" || x.category === cat) && words.every((w) => `${x.name} ${t(x.name)}`.toLowerCase().includes(w))
  );
  const chosen = tests.filter((x) => picked.includes(x._id));
  const total = chosen.reduce((s, x) => s + x.price, 0);
  const toggle = (idv) =>
    setPicked((p) => (p.includes(idv) ? p.filter((x) => x !== idv) : p.length >= MAX ? p : [...p, idv]));

  const bookPath = `/health-packages/tests/book?ids=${picked.join(",")}`;
  const bookTo = !user ? `/login?next=${encodeURIComponent(bookPath)}` : user.role === "patient" ? bookPath : null;
  const phone = HOSPITAL.phone;

  if (data === null) return <p className="text-muted">{t("Loading…")}</p>;
  if (!tests.length) {
    return (
      <div className="pub-empty">
        <span className="pub-empty__icon"><Icon name="flask" size={28} /></span>
        <h2>{t("Lab tests will be listed here soon")}</h2>
        <p>{t("Call us to book a test or ask about prices.")}</p>
        {phone && <a className="pub-btn pub-btn--primary" href={telHref(phone)}>{t("Call {phone}", { phone: fmtPhone(phone) })}</a>}
      </div>
    );
  }

  return (
    <div className="pub-labs">
      <div className="pub-labs__tools">
        <label className="pub-search">
          <Icon name="search" size={18} />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("Search a test (for example: CBC, sugar, thyroid, X-ray)")}
            aria-label={t("Search a test")}
          />
        </label>
        <div className="pub-chips" role="group" aria-label={t("Category")}>
          <button type="button" className={cat === "all" ? "is-on" : ""} aria-pressed={cat === "all"} onClick={() => setCat("all")}>
            {t("All tests")}
          </button>
          {cats.map(([k, label]) => (
            <button key={k} type="button" className={cat === k ? "is-on" : ""} aria-pressed={cat === k} onClick={() => setCat(k)}>
              {t(label)}
            </button>
          ))}
        </div>
      </div>

      {shown.length ? (
        <ul className="pub-labs__list">
          {shown.map((x) => {
            const on = picked.includes(x._id);
            return (
              <li key={x._id}>
                <label className={`pub-lab${on ? " is-on" : ""}`}>
                  <input type="checkbox" checked={on} onChange={() => toggle(x._id)} disabled={!on && picked.length >= MAX} />
                  <span className="pub-lab__name">
                    {t(x.name)}
                    <small>{t(data.categories[x.category] || "")}</small>
                  </span>
                  <span className="pub-lab__price">₹{x.price.toLocaleString("en-IN")}</span>
                </label>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-muted py-3">{t('No test matches "{q}"', { q: q.trim() })}</p>
      )}

      <div className={`pub-labs__bar${picked.length ? " is-on" : ""}`} aria-live="polite">
        <div>
          <b>
            {picked.length
              ? t("{n} selected · ₹{total}", { n: picked.length, total: total.toLocaleString("en-IN") })
              : t("Select the tests you need")}
          </b>
          <small>{picked.length >= MAX ? t("Up to {n} tests at a time", { n: MAX }) : t("Pay online, or call us and book by phone.")}</small>
        </div>
        <div className="pub-labs__actions">
          {phone && (
            <a className="pub-btn pub-btn--outline pub-btn--sm" href={telHref(phone)}>
              <Icon name="phone" size={16} /> {t("Call to book")}
            </a>
          )}
          {bookTo ? (
            <Link
              to={bookTo}
              className={`pub-btn pub-btn--primary pub-btn--sm${picked.length ? "" : " is-disabled"}`}
              aria-disabled={!picked.length}
              onClick={(e) => !picked.length && e.preventDefault()}
            >
              {t("Book online")}
            </Link>
          ) : (
            <small className="text-muted">{t("Log in with a patient account to book online.")}</small>
          )}
        </div>
      </div>
    </div>
  );
};

export default LabTestPicker;
