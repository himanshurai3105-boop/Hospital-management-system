import { useState, useEffect, useCallback } from "react";
import { toast } from "react-toastify";
import api from "../../services/api";
import Navbar from "../../components/Navbar";
import { MONTHS, fmtRange } from "../../utils/dates";

const TYPES = { casual: "Casual", sick: "Sick", emergency: "Emergency", other: "Other" };
const STATUS = { pending: "warning text-dark", approved: "success", rejected: "danger", cancelled: "secondary" };
const WHO = [
  ["", "Everyone"], ["doctor", "Doctors"], ["receptionist", "Receptionists"], ["staff:pharmacist", "Pharmacists"],
  ["staff:lab_technician", "Lab technicians"], ["staff:bed_coordinator", "Bed coordinators"], ["staff", "All staff"],
];
const roleText = (u) => (u.role === "staff" ? (u.staffType || "staff").replace(/_/g, " ") : u.role) + (u.specialization ? ` · ${u.specialization}` : "");
const curYear = Number(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 4));

const LeaveCard = ({ l, onDone }) => {
  const [note, setNote] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [busy, setBusy] = useState(false);

  const act = async (action) => {
    if (action === "approve") {
      const warn = l.impactCount ? `\n\n${l.impactCount} patient booking(s) in these dates will be cancelled and fully refunded.` : "";
      if (!window.confirm(`Approve leave ${fmtRange(l.from, l.to)} for ${l.user?.name}?${warn}`)) return;
    }
    setBusy(true);
    try {
      const res = await api.put(`/leaves/${l._id}/review`, { action, note });
      const r = res.data.result;
      toast.success(action === "approve" ? `Approved${r ? ` · ${r.cancelled} booking(s) cancelled, ${r.refunded} refunded` : ""}` : "Rejected");
      window.dispatchEvent(new Event("leaves-changed"));
      onDone();
    } catch (e) {
      toast.error(e.response?.data?.message || "Could not update");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card shadow-sm p-3 mb-3">
      <div className="d-flex justify-content-between flex-wrap gap-2">
        <div>
          <h6 className="mb-0">{l.user?.name} <small className="text-muted">{l.user?.hospitalId}</small></h6>
          <small className="text-muted text-capitalize">{l.user ? roleText(l.user) : l.role}</small>
        </div>
        <span className={`badge bg-${STATUS[l.status]} align-self-start text-capitalize`}>{l.status}</span>
      </div>
      <p className="mb-1 mt-2"><strong>{fmtRange(l.from, l.to)}</strong> · {l.days} day(s) · {TYPES[l.type]}</p>
      <p className="mb-1 text-muted">{l.reason}</p>
      {l.status === "pending" && l.role === "doctor" && l.impactCount > 0 && (
        <div className="alert alert-warning small py-2 mb-2">{l.impactCount} patient booking(s) fall in these dates and will be cancelled with a full refund on approval.</div>
      )}
      {l.status !== "pending" && (
        <small className="text-muted">
          {l.reviewedBy?.name ? `By ${l.reviewedBy.name}` : ""}{l.adminNote ? ` · ${l.adminNote}` : ""}
          {l.status === "approved" && l.cancelledBookings > 0 ? ` · ${l.cancelledBookings} booking(s) cancelled` : ""}
        </small>
      )}
      {l.status === "pending" && (
        <div className="mt-2">
          {rejecting ? (
            <div className="d-flex flex-wrap gap-2">
              <input className="form-control" style={{ maxWidth: "320px" }} placeholder="Reason for rejecting" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
              <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => act("reject")}>Confirm reject</button>
              <button className="btn btn-link btn-sm" onClick={() => setRejecting(false)}>Cancel</button>
            </div>
          ) : (
            <div className="d-flex gap-2">
              <button className="btn btn-success btn-sm" disabled={busy} onClick={() => act("approve")}>Approve</button>
              <button className="btn btn-outline-danger btn-sm" onClick={() => setRejecting(true)}>Reject</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const LeaveManager = () => {
  const [tab, setTab] = useState("pending");
  const [who, setWho] = useState("");
  const [q, setQ] = useState("");
  const [year, setYear] = useState(String(curYear));
  const [month, setMonth] = useState("");
  const [page, setPage] = useState(1);
  const [list, setList] = useState({ items: [], total: 0, pages: 1 });
  const [summary, setSummary] = useState({ rows: [] });
  const [stats, setStats] = useState({ pending: 0, onLeaveToday: [] });

  useEffect(() => setPage(1), [tab, who, q, year, month]);

  const load = useCallback(async () => {
    const common = { who: who || undefined, q: q.trim() || undefined, year, month: year === "all" ? undefined : month || undefined };
    try {
      const [l, st] = await Promise.all([
        api.get("/leaves", { params: { ...common, status: tab === "all" ? undefined : tab, page } }),
        api.get("/leaves/stats"),
      ]);
      setList(l.data);
      setStats(st.data);
      if (year !== "all") {
        const s = await api.get("/leaves/admin/summary", { params: { ...common } });
        setSummary(s.data);
      } else {
        setSummary({ rows: [] });
      }
    } catch (e) {
      toast.error(e.response?.data?.message || "Could not load leaves");
    }
  }, [tab, who, q, year, month, page]);

  useEffect(() => {
    const t = setTimeout(load, 350);
    return () => clearTimeout(t);
  }, [load]);

  const years = [];
  for (let y = curYear + 1; y >= curYear - 4; y--) years.push(y);

  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5">
        <h3 className="mb-3">Leave Management</h3>

        <div className="card p-3 mb-3 shadow-sm">
          <strong className="mb-2">On leave today ({stats.onLeaveToday.length})</strong>
          {stats.onLeaveToday.length === 0 ? (
            <small className="text-muted">Nobody is on leave today.</small>
          ) : (
            <div className="d-flex flex-wrap gap-2">
              {stats.onLeaveToday.map((l) => (
                <span key={l._id} className="badge bg-danger fw-normal">
                  {l.user.name} · <span className="text-capitalize">{roleText(l.user)}</span> · till {fmtRange(l.to, l.to)}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="card p-3 mb-3 shadow-sm">
          <div className="faq-cats mb-2">
            {[["pending", `Pending (${stats.pending})`], ["approved", "Approved"], ["rejected", "Rejected"], ["cancelled", "Cancelled"], ["all", "All"]].map(([k, label]) => (
              <button key={k} type="button" className={`faq-cat${tab === k ? " is-active" : ""}`} onClick={() => setTab(k)}>{label}</button>
            ))}
          </div>
          <div className="row g-2">
            <div className="col-md-4"><input className="form-control" placeholder="🔍 Name or Hospital ID" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div className="col-md-3">
              <select className="form-select" value={who} onChange={(e) => setWho(e.target.value)}>
                {WHO.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div className="col-6 col-md-2">
              <select className="form-select" value={year} onChange={(e) => setYear(e.target.value)}>
                <option value="all">All time</option>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div className="col-6 col-md-3">
              <select className="form-select" value={month} onChange={(e) => setMonth(e.target.value)} disabled={year === "all"}>
                <option value="">All months</option>
                {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </select>
            </div>
          </div>
        </div>

        {list.items.length === 0 && <p className="text-muted">No leave requests here.</p>}
        {list.items.map((l) => <LeaveCard key={`${l._id}-${l.status}`} l={l} onDone={load} />)}

        {list.pages > 1 && (
          <div className="d-flex justify-content-between align-items-center mb-4">
            <button className="btn btn-sm btn-outline-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
            <small>Page {list.page} of {list.pages}</small>
            <button className="btn btn-sm btn-outline-secondary" disabled={page >= list.pages} onClick={() => setPage(page + 1)}>Next →</button>
          </div>
        )}

        {year !== "all" && (
          <>
            <h5 className="mt-4 mb-2">Approved leave days in {year}{month ? `, ${MONTHS[month - 1]}` : ""}</h5>
            <div className="table-responsive">
              <table className="table table-bordered align-middle bg-white">
                <thead className="table-light">
                  <tr><th>Person</th><th>Role</th><th>{year} total</th>{month && <th>{MONTHS[month - 1]}</th>}</tr>
                </thead>
                <tbody>
                  {summary.rows.length === 0 && <tr><td colSpan="4" className="text-center text-muted">No approved leave.</td></tr>}
                  {summary.rows.map((r) => (
                    <tr key={r.user._id}>
                      <td>{r.user.name}<div className="small text-muted">{r.user.hospitalId}</div></td>
                      <td className="text-capitalize">{roleText(r.user)}</td>
                      <td><strong>{r.yearDays}</strong> day(s)</td>
                      {month && <td>{r.monthDays}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default LeaveManager;