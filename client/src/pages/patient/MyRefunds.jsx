import { useState, useEffect } from "react";
import api from "../../services/api";
import Navbar from "../../components/Navbar";
import { REFUND_REASON, fmtDateTime } from "../../utils/refundLabels";

const MyRefunds = () => {
  const [items, setItems] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/refunds/my");
        setItems(res.data);
      } catch (e) {
        setItems([]);
      }
    })();
  }, []);

  const total = (items || []).filter((r) => r.status === "processed").reduce((s, r) => s + (r.amount || 0), 0);

  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5">
        <h3 className="mb-3">My Refunds</h3>
        {items === null && <p>Loading...</p>}
        {items && items.length === 0 && <p className="text-muted">No refunds yet.</p>}
        {items && items.length > 0 && (
          <>
            <div className="card shadow-sm p-3 mb-3" style={{ maxWidth: "320px" }}>
              <small className="text-muted">Total refunded</small>
              <h4 className="text-success mb-0">₹{total}</h4>
            </div>
            <div className="table-responsive">
              <table className="table table-bordered align-middle bg-white">
                <thead className="table-light">
                  <tr><th>Date</th><th>Doctor</th><th>Reason</th><th>Paid</th><th>Refund</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {items.map((r) => (
                    <tr key={r._id}>
                      <td>{fmtDateTime(r.createdAt)}</td>
                      <td>{r.doctor?.name || "-"}</td>
                      <td>{REFUND_REASON[r.reason] || r.reason}</td>
                      <td>{r.originalAmount != null ? `₹${r.originalAmount}` : "-"}</td>
                      <td><strong>₹{r.amount ?? "-"}</strong></td>
                      <td>
                        <span className={`badge bg-${r.status === "processed" ? "success" : "warning text-dark"}`}>
                          {r.status === "processed" ? "Refunded" : "Processing"}
                        </span>
                        <div className="small text-muted">Ref ...{r.paymentRef}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <small className="text-muted">Refunds reach your original payment method in about 5 to 7 working days.</small>
          </>
        )}
      </div>
    </>
  );
};

export default MyRefunds;