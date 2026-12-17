import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import Navbar from "../../components/Navbar";
import ForBadge from "../../components/ForBadge";
import { useLang } from "../../i18n/LangContext";

const STATUS = {
  booked: ["Booked", "primary"],
  sample_collected: ["Sample collected", "info"],
  completed: ["Completed", "success"],
  cancelled: ["Cancelled", "secondary"],
  no_show: ["Missed", "warning"],
};

const MyPackages = () => {
  const { t, lang } = useLang();
  const [list, setList] = useState(null);
  const [busy, setBusy] = useState(null);
  const locale = lang === "hi" ? "hi-IN" : "en-IN";

  const load = () =>
    api
      .get("/packages/bookings/mine")
      .then((r) => setList(r.data))
      .catch(() => setList([]));

  useEffect(() => {
    load();
  }, []);

  const cancel = async (b) => {
    if (!window.confirm(t("Cancel {name} on {date}? The full amount will be refunded.", { name: b.snapshot?.name, date: b.date }))) return;
    setBusy(b._id);
    try {
      const { data } = await api.put(`/packages/bookings/${b._id}/cancel`);
      toast.success(data.message);
      load();
    } catch (e) {
      toast.error(e.response?.data?.message || t("Could not cancel"));
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5" style={{ maxWidth: "900px" }}>
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
          <div>
            <h3 className="mb-1">{t("My Health Packages")}</h3>
            <p className="text-muted mb-0">{t("Your booked health check-ups. Reports appear in your Health Timeline.")}</p>
          </div>
          <Link to="/health-packages" className="btn btn-primary">+ {t("Book a check-up")}</Link>
        </div>

        {list === null ? (
          <p>{t("Loading…")}</p>
        ) : list.length === 0 ? (
          <div className="hr-empty">
            <span aria-hidden="true">🩺</span>
            <strong>{t("No check-ups booked yet")}</strong>
            <p className="small text-muted">{t("A yearly check-up finds problems early, when they are easier to treat.")}</p>
            <Link to="/health-packages" className="btn btn-primary btn-sm">{t("See packages")}</Link>
          </div>
        ) : (
          <div className="d-grid gap-3">
            {list.map((b) => {
              const [label, color] = STATUS[b.status] || [b.status, "secondary"];
              const dt = new Date(b.date + "T00:00:00");
              return (
                <div key={b._id} className="card shadow-sm p-3">
                  <div className="d-flex justify-content-between gap-2 flex-wrap">
                    <div>
                      <h6 className="mb-1">{t(b.snapshot?.name || "Health check-up")}</h6>
                      <div className="small text-muted">
                        {dt.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {b.slotLabel}
                      </div>
                      <ForBadge item={b} className="d-inline-block mt-1" />
                    </div>
                    <div className="text-end">
                      <span className={`badge bg-${color}`}>{t(label)}</span>
                      <div className="small mt-1">₹{b.amountPaid}</div>
                      {b.refundAmount > 0 && <div className="small text-success">{t("₹{n} refunded", { n: b.refundAmount })}</div>}
                    </div>
                  </div>
                  {b.status === "booked" && b.snapshot?.preparation && (
                    <div className="small mt-2 text-warning-emphasis">⏰ {t(b.snapshot.preparation)}</div>
                  )}
                  {b.canCancel && (
                    <div className="mt-2">
                      <button className="btn btn-sm btn-outline-danger" disabled={busy === b._id} onClick={() => cancel(b)}>
                        {busy === b._id ? t("Please wait…") : t("Cancel and get refund")}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};

export default MyPackages;
