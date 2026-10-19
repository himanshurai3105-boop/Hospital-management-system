import { useState, useEffect, useCallback } from "react";
import { toast } from "react-toastify";
import api from "../../services/api";
import Navbar from "../../components/Navbar";
import { REFUND_REASON, fmtDateTime } from "../../utils/refundLabels";

const Refunds = () => {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [reason, setReason] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, pages: 1, totals: {} });

  const badRange = from && to && from > to;
  useEffect(() => setPage(1), [q, status, reason, from, to]);

  const load = useCallback(async () => {
    if (badRange) return;
    try {
      const res = await api.get("/refunds", {
        params: { q: q.trim() || undefined, status: status || undefined, reason: reason || undefined, from: from || undefined, to: to || undefined, page },
      });
      setData(res.data);
    } catch (e) {
      toast.error(e.response?.data?.message || "Could not load refunds");
    }
  }, [q, status, reason, from, to, page, badRange]);

  useEffect(() => {
    const t = setTimeout(load, 350);
    return () => clearTimeout(t);
  }, [load]);

  const retry = async (id) => {
    try {
      const res = await api.post(`/refunds/${id}/retry`);
      toast.success(res.data.message);
      load();
    } catch (e) {
      toast.error(e.response?.data?.message || "Retry failed");
    }
  };

  const t = data.totals || {};

  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5">
        <h3 className="mb-3">Refunds</h3>

        <div className="row g-3 mb-3">
          <div className="col-6 col-md-4"><div className="card p-3"><small className="text-muted">Refunded (filtered)</small><h4 className="text-success mb-0">₹{t.processedAmount || 0}</h4></div></div>
          <div className="col-6 col-md-4"><div className="card p-3"><small className="text-muted">Completed</small><h4 className="mb-0">{t.processedCount || 0}</h4></div></div>
          <div className="col-12 col-md-4"><div className="card p-3"><small className="text-muted">Failed, need action</small><h4 className={`mb-0 ${t.failedCount ? "text-danger" : ""}`}>{t.failedCount || 0}</h4></div></div>
        </div>

        <div className="card p-3 mb-3 shadow-sm">
          <div className="row g-2">
            <div className="col-md-4"><input className="form-control" placeholder="🔍 Patient name, Hospital ID or payment ID" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div className="col-6 col-md-2">
              <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">All status</option><option value="processed">Refunded</option><option value="failed">Failed</option>
              </select>
            </div>
            <div className="col-6 col-md-3">
              <select className="form-select" value={reason} onChange={(e) => setReason(e.target.value)}>
                <option value="">All reasons</option>
                {Object.entries(REFUND_REASON).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div className="col-6 col-md-1"><input type="date" className="form-control px-1" title="From" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
            <div className="col-6 col-md-2"><input type="date" className="form-control" title="To" value={to} onChange={(e) => setTo(e.target.value)} /></div>
          </div>
          {badRange && <div className="text-danger small mt-2">"From" date "To" date se pehle honi chahiye.</div>}
        </div>

        <div className="table-responsive">
          <table className="table table-bordered align-middle bg-white">
            <thead className="table-light">
              <tr><th>Date</th><th>Patient</th><th>Doctor</th><th>Reason</th><th>Paid</th><th>Refund</th><th>Status</th></tr>
            </thead>
            <tbody>
              {data.items.length === 0 && <tr><td colSpan="7" className="text-center text-muted">No refunds found.</td></tr>}
              {data.items.map((r) => (
                <tr key={r._id}>
                  <td>{fmtDateTime(r.createdAt)}</td>
                  <td>{r.patient?.name || "-"}<div className="small text-muted">{r.patient?.hospitalId}</div></td>
                  <td>{r.doctor?.name || "-"}</td>
                  <td>{REFUND_REASON[r.reason] || r.reason}{r.note && <div className="small text-muted">{r.note}</div>}</td>
                  <td>{r.originalAmount != null ? `₹${r.originalAmount}` : "-"}</td>
                  <td><strong>₹{r.amount ?? "-"}</strong></td>
                  <td>
                    <span className={`badge bg-${r.status === "processed" ? "success" : "danger"}`}>{r.status === "processed" ? "Refunded" : "Failed"}</span>
                    <div className="small text-muted">{r.paymentId}</div>
                    {r.status === "failed" && (
                      <>
                        <div className="small text-danger">{r.error}</div>
                        <button className="btn btn-sm btn-outline-danger mt-1" onClick={() => retry(r._id)}>Retry</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {data.pages > 1 && (
          <div className="d-flex justify-content-between align-items-center">
            <button className="btn btn-sm btn-outline-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
            <small>Page {data.page} of {data.pages}</small>
            <button className="btn btn-sm btn-outline-secondary" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
          </div>
        )}
      </div>
    </>
  );
};

export default Refunds;