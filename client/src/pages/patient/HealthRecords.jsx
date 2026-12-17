import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import Navbar from "../../components/Navbar";
import { useAuth } from "../../context/AuthContext";
import { useLang } from "../../i18n/LangContext";
import { openLabPdf, openRxPdf } from "../../utils/labPdf";
import { relationLabel } from "../../utils/patientLabel";

const TYPES = [
  ["all", "Everything"],
  ["visit", "Visits"],
  ["prescription", "Prescriptions"],
  ["lab", "Lab results"],
  ["checkup", "Check-ups"],
];
const ICON = { visit: "🩺", prescription: "📝", lab: "🧪", checkup: "🫀" };
const CHECKUP_STATUS = {
  booked: ["Booked", "primary"],
  sample_collected: ["Sample collected", "info"],
  completed: ["Completed", "success"],
  cancelled: ["Cancelled", "secondary"],
  no_show: ["Missed", "warning"],
};
const STATUS_CLASS = { confirmed: "info", waiting: "warning", completed: "success", cancelled: "secondary", pending: "secondary" };
// "40 – 60", sirf upar ki seema ho to "≤ 200", sirf neeche ki to "≥ 40"
const rangeOf = (v) => {
  const u = v.unit ? ` ${v.unit}` : "";
  if (v.refMin != null && v.refMax != null) return `${v.refMin} – ${v.refMax}${u}`;
  if (v.refMax != null) return `≤ ${v.refMax}${u}`;
  if (v.refMin != null) return `≥ ${v.refMin}${u}`;
  return v.refText || "-";
};

const FLAG = {
  high: ["▲", "High", "hr-flag--bad"],
  low: ["▼", "Low", "hr-flag--warn"],
  abnormal: ["⚠", "Abnormal", "hr-flag--bad"],
};

const HealthRecords = () => {
  const { user } = useAuth();
  const { t, lang } = useLang();
  const [params, setParams] = useSearchParams();
  const member = params.get("member") || "all";
  const [type, setType] = useState("all");
  const [members, setMembers] = useState([]);
  // Kis member ka data aaya hai, uske saath rakhte hain: member badalte hi purana data nahi dikhta
  const [data, setData] = useState({ member: null, events: null });
  const events = data.member === member ? data.events : null;
  const [opening, setOpening] = useState(null);

  const locale = lang === "hi" ? "hi-IN" : "en-IN";
  const fmtDay = (d) => new Date(d).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  const fmtMonth = (d) => new Date(d).toLocaleDateString(locale, { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

  useEffect(() => {
    api.get("/family").then((r) => setMembers(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    let alive = true;
    api
      .get("/family/timeline", { params: { member } })
      .then((r) => alive && setData({ member, events: r.data.events }))
      .catch((e) => {
        if (!alive) return;
        toast.error(e.response?.data?.message || t("Could not load health records"));
        setData({ member, events: [] });
      });
    return () => {
      alive = false;
    };
  }, [member]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickMember = (id) => {
    const next = new URLSearchParams(params);
    if (id === "all") next.delete("member");
    else next.set("member", id);
    setParams(next, { replace: true });
  };

  const shown = useMemo(() => (events || []).filter((e) => type === "all" || e.type === type), [events, type]);

  // Mahine ke hisaab se group
  const groups = useMemo(() => {
    const out = [];
    for (const e of shown) {
      const key = fmtMonth(e.at);
      if (!out.length || out[out.length - 1].key !== key) out.push({ key, items: [] });
      out[out.length - 1].items.push(e);
    }
    return out;
  }, [shown, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const counts = useMemo(() => {
    const c = { visit: 0, prescription: 0, lab: 0, flagged: 0 };
    for (const e of events || []) {
      if (e.type === "visit" && e.status === "completed") c.visit += 1;
      if (e.type === "prescription") c.prescription += 1;
      if (e.type === "lab" && e.status === "completed") c.lab += 1;
      if (e.type === "lab") c.flagged += (e.values || []).filter((v) => FLAG[v.flag]).length;
    }
    return c;
  }, [events]);

  const open = async (kind, id) => {
    setOpening(id);
    try {
      if (kind === "lab") await openLabPdf(id);
      else await openRxPdf(id);
    } catch {
      toast.error(t("Could not open the PDF. Please try again."));
    } finally {
      setOpening(null);
    }
  };

  const whoLabel = (w) => (w.id === "self" ? `${user?.name || ""} (${t("You")})` : `${w.name} (${t(relationLabel(w.relation))})`);
  const selected = member === "all" ? null : member === "self" ? { name: user?.name } : members.find((m) => m._id === member);

  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5 hr-page" style={{ maxWidth: "980px" }}>
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
          <div>
            <h3 className="mb-1">{t("Health Timeline")}</h3>
            <p className="text-muted mb-0">{t("Every visit, prescription and lab result in one place, newest first.")}</p>
          </div>
          <div className="d-flex gap-2 hr-noprint">
            <Link to="/patient/family" className="btn btn-outline-secondary">{t("My Family")}</Link>
            <button className="btn btn-outline-primary" onClick={() => window.print()} disabled={!shown.length}>
              🖨️ {t("Print / save as PDF")}
            </button>
          </div>
        </div>

        {/* Kiski history */}
        <div className="hr-chips hr-noprint" role="group" aria-label={t("Whose records")}>
          <button className={member === "all" ? "is-on" : ""} aria-pressed={member === "all"} onClick={() => pickMember("all")}>
            {t("Whole family")}
          </button>
          <button className={member === "self" ? "is-on" : ""} aria-pressed={member === "self"} onClick={() => pickMember("self")}>
            {user?.name} ({t("You")})
          </button>
          {members.map((m) => (
            <button key={m._id} className={member === m._id ? "is-on" : ""} aria-pressed={member === m._id} onClick={() => pickMember(m._id)}>
              {m.name} ({t(relationLabel(m.relation))})
            </button>
          ))}
          {members.length === 0 && (
            <Link to="/patient/family" className="hr-chips__add">+ {t("Add family member")}</Link>
          )}
        </div>

        {selected && <h5 className="hr-printonly">{selected.name}</h5>}

        {/* Chhota hisaab */}
        {events && events.length > 0 && (
          <div className="hr-stats">
            <div><strong>{counts.visit}</strong><span>{t("visits completed")}</span></div>
            <div><strong>{counts.prescription}</strong><span>{t("prescriptions")}</span></div>
            <div><strong>{counts.lab}</strong><span>{t("lab results")}</span></div>
            <div className={counts.flagged ? "hr-stats__warn" : ""}>
              <strong>{counts.flagged}</strong>
              <span>{t("values outside the normal range")}</span>
            </div>
          </div>
        )}

        <div className="hr-chips hr-chips--small hr-noprint" role="group" aria-label={t("Show")}>
          {TYPES.map(([v, l]) => (
            <button key={v} className={type === v ? "is-on" : ""} aria-pressed={type === v} onClick={() => setType(v)}>
              {t(l)}
            </button>
          ))}
        </div>

        {events === null ? (
          <p className="text-muted">{t("Loading…")}</p>
        ) : shown.length === 0 ? (
          <div className="hr-empty">
            <span aria-hidden="true">📋</span>
            <strong>{t("Nothing here yet")}</strong>
            <p className="text-muted small mb-3">{t("Visits, prescriptions and lab results will appear here after the first appointment.")}</p>
            <Link
              to={`/patient/book-appointment?type=daily${member !== "all" && member !== "self" ? `&member=${member}` : ""}`}
              className="btn btn-primary btn-sm hr-noprint"
            >
              {t("Book a visit")}
            </Link>
          </div>
        ) : (
          groups.map((g) => (
            <section key={g.key} className="hr-month">
              <h6 className="hr-month__title">{g.key}</h6>
              <ol className="hr-list">
                {g.items.map((e) => (
                  <li key={`${e.type}-${e.id}`} className={`hr-item hr-item--${e.type}`}>
                    <span className="hr-item__icon" aria-hidden="true">{ICON[e.type]}</span>
                    <div className="hr-item__card">
                      <div className="hr-item__head">
                        <div>
                          <div className="hr-item__kind">
                            {e.type === "visit"
                              ? t("Visit")
                              : e.type === "prescription"
                                ? t("Prescription")
                                : e.type === "checkup"
                                  ? t("Health check-up")
                                  : t("Lab test")}
                            <span className="text-muted"> · {fmtDay(e.at)}</span>
                          </div>
                          <h6 className="mb-0">
                            {e.type === "lab"
                              ? e.testName
                              : e.type === "checkup"
                                ? t(e.packageName)
                                : e.doctor
                                  ? `Dr. ${e.doctor.name}`
                                  : t("Doctor")}
                            {e.type !== "lab" && e.type !== "checkup" && e.doctor?.specialization && (
                              <span className="text-muted fw-normal"> · {t(e.doctor.specialization)}</span>
                            )}
                          </h6>
                        </div>
                        {member === "all" && <span className="hr-who">{whoLabel(e.who)}</span>}
                      </div>

                      {e.type === "visit" && (
                        <div className="small mt-2">
                          <span className={`badge bg-${STATUS_CLASS[e.status] || "secondary"} me-2`}>{t(e.status[0].toUpperCase() + e.status.slice(1))}</span>
                          {e.slot}
                          {e.amountPaid > 0 && ` · ₹${e.amountPaid}`}
                          {e.refundAmount > 0 && ` · ${t("₹{n} refunded", { n: e.refundAmount })}`}
                          {e.reason && <div className="text-muted mt-1">{t("Reason")}: {e.reason}</div>}
                        </div>
                      )}

                      {e.type === "checkup" && (
                        <div className="small mt-2">
                          <span className={`badge bg-${(CHECKUP_STATUS[e.status] || [])[1] || "secondary"} me-2`}>
                            {t((CHECKUP_STATUS[e.status] || [e.status])[0])}
                          </span>
                          {t("{n} tests included", { n: e.testCount })}
                          {e.amountPaid > 0 && ` · ₹${e.amountPaid}`}
                          {e.refundAmount > 0 && ` · ${t("₹{n} refunded", { n: e.refundAmount })}`}
                        </div>
                      )}

                      {e.type === "prescription" && (
                        <div className="mt-2">
                          <div><strong>{t("Diagnosis")}:</strong> {e.diagnosis}</div>
                          {e.advice && <div className="small mt-1"><strong>{t("Advice")}:</strong> {e.advice}</div>}
                          {e.medicines.length > 0 && (
                            <div className="hr-meds">
                              {e.medicines.map((m, i) => (
                                <span key={i}>💊 {m.name} × {m.quantity}</span>
                              ))}
                            </div>
                          )}
                          <div className="d-flex align-items-center flex-wrap gap-2 mt-2">
                            {e.followUpDate && (
                              <span className="small text-muted">📅 {t("Follow-up on {date}", { date: fmtDay(e.followUpDate) })}</span>
                            )}
                            <button
                              className="btn btn-sm btn-outline-primary ms-auto hr-noprint"
                              onClick={() => open("rx", e.id)}
                              disabled={opening === e.id}
                            >
                              {opening === e.id ? t("Opening…") : `📄 ${t("Prescription PDF")}`}
                            </button>
                          </div>
                        </div>
                      )}

                      {e.type === "lab" && (
                        <div className="mt-2">
                          {e.status !== "completed" ? (
                            <span className="badge bg-secondary">
                              {e.status === "sample_collected" ? t("Sample collected, result pending") : t("Ordered, sample not taken yet")}
                            </span>
                          ) : (
                            <>
                              {e.values.length > 0 && (
                                <table className="hr-values">
                                  <thead>
                                    <tr>
                                      <th>{t("Test")}</th>
                                      <th>{t("Result")}</th>
                                      <th>{t("Normal range")}</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {e.values.map((v, i) => {
                                      const f = FLAG[v.flag];
                                      return (
                                        <tr key={i} className={f ? "hr-values__out" : ""}>
                                          <td>{v.name}</td>
                                          <td>
                                            <span className={f ? `hr-flag ${f[2]}` : ""}>
                                              {v.value} {v.unit}
                                              {f && <> {f[0]} {t(f[1])}</>}
                                            </span>
                                          </td>
                                          <td className="text-muted">{rangeOf(v)}</td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              )}
                              {e.values.some((v) => FLAG[v.flag]) && (
                                <p className="small hr-note mb-0 mt-2">
                                  {t("Some values are outside the normal range. Please show this report to your doctor before deciding anything.")}
                                </p>
                              )}
                              {e.remarks && <div className="small text-muted mt-1">{t("Lab remarks")}: {e.remarks}</div>}
                              <div className="d-flex mt-2">
                                <button
                                  className="btn btn-sm btn-outline-primary ms-auto hr-noprint"
                                  onClick={() => open("lab", e.id)}
                                  disabled={opening === e.id}
                                >
                                  {opening === e.id ? t("Opening…") : `📄 ${t("Lab report PDF")}`}
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ))
        )}
      </div>
    </>
  );
};

export default HealthRecords;
