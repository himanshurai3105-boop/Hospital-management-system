import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import { HOSPITAL } from "../../config/hospitalInfo";
import { drName } from "../../utils/publicLinks";
import { useLang } from "../../i18n/LangContext";

// Home page ka asli, chalta hua token board (wahi data jo hospital ki TV par dikhta hai).
// Patient ka naam kabhi nahi, sirf doctor aur token number.
const MAX_ROWS = 4;

const LiveBoard = () => {
  const { t } = useLang();
  const [rows, setRows] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const prev = useRef({});
  const [changed, setChanged] = useState({});

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await api.get("/appointments/queue/display");
        const list = (res.data.doctors || [])
          .filter((d) => d.nowServing != null)
          .sort((a, b) => b.waiting - a.waiting)
          .slice(0, MAX_ROWS);
        const ch = {};
        for (const d of list) if (prev.current[d.id] != null && prev.current[d.id] !== d.nowServing) ch[d.id] = d.nowServing;
        prev.current = Object.fromEntries(list.map((d) => [d.id, d.nowServing]));
        if (alive) {
          setRows(list);
          setChanged(ch);
        }
      } catch {
        if (alive) setRows((r) => r || []);
      }
    };
    load();
    const t = setInterval(load, 15000);
    const c = setInterval(() => setNow(new Date()), 30000);
    return () => {
      alive = false;
      clearInterval(t);
      clearInterval(c);
    };
  }, []);

  const opdHours = HOSPITAL.hours?.[0];

  return (
    <div className="pub-board" aria-live="polite">
      <div className="pub-board__top">
        <span className="pub-board__title">
          <span className="pub-live-dot" aria-hidden="true" />
          {t("Live at {name} right now", { name: HOSPITAL.name.split(" ")[0] })}
        </span>
        <span className="pub-board__clock">
          {now.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}
        </span>
      </div>

      {rows === null ? (
        <div className="pub-board__empty">
          <p>{t("Checking the queue…")}</p>
        </div>
      ) : rows.length === 0 ? (
        <div className="pub-board__empty">
          <b>{t("No OPD queue running right now")}</b>
          <p>{opdHours ? `${t(opdHours[0])}: ${t(opdHours[1])}. ` : ""}{t("Book your token ahead and track it here.")}</p>
        </div>
      ) : (
        rows.map((d) => (
          <div className="pub-board__row" key={d.id}>
            <div className="pub-board__doc">
              <b>{drName(d.name)}</b>
              <span>
                {t(d.specialization)}, {t("{n} waiting", { n: d.waiting })}
              </span>
            </div>
            <div className="pub-board__token">
              <small>{t("Now serving")}</small>
              <strong key={`${d.id}-${d.nowServing}`} className={changed[d.id] ? "is-new" : ""}>
                #{d.nowServing}
              </strong>
            </div>
          </div>
        ))
      )}

      <div className="pub-board__foot">
        <span>{t("Updates every 15 seconds")}</span>
        <Link to="/queue-display">{t("Full queue board")}</Link>
      </div>
    </div>
  );
};

export default LiveBoard;
