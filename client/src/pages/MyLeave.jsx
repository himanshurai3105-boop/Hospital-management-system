import { useState, useEffect, useCallback } from "react";
import { toast } from "react-toastify";
import api from "../services/api";
import Navbar from "../components/Navbar";
import DashboardHero from "../components/DashboardHero";
import { useAuth } from "../context/AuthContext";
import { MONTHS, fmtRange } from "../utils/dates";

const TYPES = { casual: "Casual", sick: "Sick", emergency: "Emergency", other: "Other" };
const STATUS = { pending: ["Pending", "warning text-dark"], approved: ["Approved", "success"], rejected: ["Rejected", "danger"], cancelled: ["Cancelled", "secondary"] };
const todayStr = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const daysIn = (a, b) => (a && b && b >= a ? Math.round((Date.parse(b) - Date.parse(a)) / 86400000) + 1 : 0);

const MyLeave = () => {
  const { user } = useAuth();
  const now = new Date();
  const curYear = Number(todayStr().slice(0, 4));
  const [year, setYear] = useState(String(curYear));
  const [month, setMonth] = useState("");
  const [data, setData] = useState({ items: [], summary: { byMonth: Array(12).fill(0), byType: {} } });
  const [form, setForm] = useState({ type: "casual", from: "", to: "", reason: "" });
  const [impact, setImpact] = useState(0);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/leaves/my", { params: { year, month: month || undefined } });
      setData(res.data);
    } catch (e) {
      toast.error("Could not load your leaves");
    }
  }, [year, month]);

  useEffect(() => {
    load();
  }, [load]);

  // Doctor ko dikhao ki in dinon mein kitne patients ki booking hai
  useEffect(() => {
    if (user?.role !== "doctor" || !form.from || !form.to || form.to < form.from) {
      setImpact(0);
      return undefined;
    }
    const t = setTimeout(async () => {
      try {
        const res = await api.get("/leaves/impact", { params: { from: form.from, to: form.to } });
        setImpact(res.data.count);
      } catch (e) {
        setImpact(0);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [form.from, form.to, user?.role]);

  const submit = async (e) => {
    e.preventDefault();
    if (form.to < form.from) return toast.error("End date cannot be before the start date");
    setSaving(true);
    try {
      await api.post("/leaves", form);
      toast.success("Leave request sent to admin");
      setForm({ type: "casual", from: "", to: "", reason: "" });
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not submit the leave");
    } finally {
      setSaving(false);
    }
  };

  const cancel = async (id) => {
    if (!window.confirm("Cancel this leave?")) return;
    try {
      await api.put(`/leaves/${id}/cancel`);
      toast.success("Leave cancelled");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not cancel");
    }
  };

  const s = data.summary;
  const max = Math.max(1, ...s.byMonth);
  const curMonthIdx = now.getMonth();
  const shownMonth = month ? Number(month) - 1 : Number(year) === curYear ? curMonthIdx : null;
  const years = [];
  for (let y = curYear + 1; y >= curYear - 4; y--) years.push(y);
  const today = todayStr();

  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5">
        <DashboardHero icon="🌴" title="My Leave" subtitle="Apply for leave, track its status and see how many days you have taken." />

        <div className="row g-3 mb-4">
          <div className="col-6 col-md-3"><div className="card p-3"><small className="text-muted">{s.year} approved days</small><h3 className="mb-0">{s.totalDays}</h3></div></div>
          <div className="col-6 col-md-3">
            <div className="card p-3">
              <small className="text-muted">{shownMonth !== null ? MONTHS[shownMonth] : "Pick a month"}</small>
              <h3 className="mb-0">{shownMonth !== null ? s.byMonth[shownMonth] : "-"}</h3>
            </div>
          </div>
          <div className="col-6 col-md-3"><div className="card p-3"><small className="text-muted">All-time approved</small><h3 className="mb-0">{s.allTimeDays ?? 0}</h3></div></div>
          <div className="col-6 col-md-3"><div className="card p-3"><small className="text-muted">Pending requests</small><h3 className="mb-0">{s.pending ?? 0}</h3></div></div>
        </div>

        <div className="row g-4">
          <div className="col-lg-5">
            <form onSubmit={submit} className="card shadow-sm p-4 h-100">
              <h5>Apply for leave</h5>
              <div className="mb-3">
                <label className="form-label">Type</label>
                <select className="form-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div className="row g-2 mb-3">
                <div className="col-6"><label className="form-label">From</label><input type="date" className="form-control" min={today} value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value, to: form.to && form.to < e.target.value ? e.target.value : form.to })} required /></div>
                <div className="col-6"><label className="form-label">To</label><input type="date" className="form-control" min={form.from || today} value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} required /></div>
              </div>
              {daysIn(form.from, form.to) > 0 && <div className="small text-muted mb-2">{daysIn(form.from, form.to)} day(s) · {fmtRange(form.from, form.to)}</div>}
              {user?.role === "doctor" && impact > 0 && (
                <div className="alert alert-warning small py-2">
                  <strong>{impact}</strong> patient booking(s) exist in these dates. When the admin approves, they are cancelled and fully refunded.
                </div>
              )}
              <div className="mb-3">
                <label className="form-label">Reason</label>
                <textarea className="form-control" rows={3} maxLength={500} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} required />
              </div>
              <button className="btn btn-primary" disabled={saving}>{saving ? "Sending..." : "Send for approval"}</button>
            </form>
          </div>

          <div className="col-lg-7">
            <div className="card shadow-sm p-4 h-100">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
                <h5 className="mb-0">Days taken in {s.year}</h5>
                <div className="d-flex gap-2">
                  <select className="form-select form-select-sm" value={year} onChange={(e) => { setYear(e.target.value); setMonth(""); }}>
                    <option value="all">All time</option>
                    {years.map((y) => <option key={y} value={y}>{y}</option>)}
                  </select>
                  <select className="form-select form-select-sm" value={month} onChange={(e) => setMonth(e.target.value)} disabled={year === "all"}>
                    <option value="">All months</option>
                    {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                  </select>
                </div>
              </div>
              <div className="month-bars">
                {s.byMonth.map((v, i) => (
                  <div key={i} title={`${MONTHS[i]}: ${v} day(s)`}>
                    <span>{v || ""}</span>
                    <div className="bar" style={{ height: `${Math.round((v / max) * 70)}px` }} />
                    <span>{MONTHS[i].slice(0, 1)}</span>
                  </div>
                ))}
              </div>
              {Object.keys(s.byType).length > 0 && (
                <div className="mt-3 small text-muted">
                  {Object.entries(s.byType).map(([k, v]) => <span key={k} className="me-3">{TYPES[k]}: <strong>{v}</strong></span>)}
                </div>
              )}
            </div>
          </div>
        </div>

        <h5 className="mt-4 mb-3">Leave history</h5>
        <div className="table-responsive">
          <table className="table table-bordered align-middle bg-white">
            <thead className="table-light">
              <tr><th>Dates</th><th>Days</th><th>Type</th><th>Reason</th><th>Status</th><th>Admin note</th><th></th></tr>
            </thead>
            <tbody>
              {data.items.length === 0 && <tr><td colSpan="7" className="text-center text-muted">No leave found.</td></tr>}
              {data.items.map((l) => (
                <tr key={l._id}>
                  <td>{fmtRange(l.from, l.to)}</td>
                  <td>{l.days}</td>
                  <td>{TYPES[l.type]}</td>
                  <td>{l.reason}</td>
                  <td><span className={`badge bg-${STATUS[l.status][1]}`}>{STATUS[l.status][0]}</span></td>
                  <td>{l.adminNote || "-"}</td>
                  <td>
                    {(l.status === "pending" || (l.status === "approved" && l.from > today)) && (
                      <button className="btn btn-sm btn-outline-danger" onClick={() => cancel(l._id)}>Cancel</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default MyLeave;