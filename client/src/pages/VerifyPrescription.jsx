import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../services/api";
import { HOSPITAL } from "../config/hospitalInfo";

// Prescription ke QR code se khulta hai. Chemist / koi bhi check kar sakta hai ki parchi asli hai.
// Diagnosis ya patient ka poora naam yahan kabhi nahi dikhta.
const fmt = (d) => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });

const VerifyPrescription = () => {
  const { code } = useParams();
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    let alive = true;
    api
      .get(`/reports/verify/${encodeURIComponent(code)}`)
      .then((res) => alive && setState({ data: res.data }))
      .catch((e) => alive && setState({ invalid: e.response?.status === 404, error: e.response?.status !== 404 }));
    return () => {
      alive = false;
    };
  }, [code]);

  const { loading, data, invalid, error } = state;

  return (
    <div className="min-vh-100 d-flex align-items-start justify-content-center py-5 px-3" style={{ background: "var(--soft-bg)" }}>
      <div className="card shadow border-0" style={{ maxWidth: 520, width: "100%", borderRadius: "var(--radius)" }}>
        <div className="p-4 text-white" style={{ background: "var(--grad)", borderRadius: "var(--radius) var(--radius) 0 0" }}>
          <div className="small opacity-75">🏥 {HOSPITAL.name}</div>
          <h4 className="mb-0 mt-1">Prescription verification</h4>
          <div className="small opacity-75 font-monospace mt-1">Rx No. {String(code).toUpperCase()}</div>
        </div>

        <div className="p-4">
          {loading ? (
            <p className="text-muted mb-0">Checking…</p>
          ) : invalid ? (
            <div className="text-center py-3">
              <div style={{ fontSize: "3rem" }}>❌</div>
              <h5 className="text-danger">Not a valid prescription</h5>
              <p className="text-muted mb-0">
                We could not find a prescription with this code. Please check with the hospital before dispensing.
              </p>
            </div>
          ) : error ? (
            <p className="text-warning mb-0">Could not check right now. Please try again in a minute.</p>
          ) : (
            <>
              <div className="d-flex align-items-center gap-2 mb-3">
                <span style={{ fontSize: "2rem" }}>✅</span>
                <div>
                  <h5 className="text-success mb-0">Genuine prescription</h5>
                  <small className="text-muted">Issued by {HOSPITAL.name}</small>
                </div>
              </div>

              <table className="table table-sm mb-3">
                <tbody>
                  <tr><th className="text-muted fw-normal">Doctor</th><td>Dr. {data.doctor?.name} <span className="text-muted">({data.doctor?.specialization})</span></td></tr>
                  <tr><th className="text-muted fw-normal">Patient</th><td>{data.patient?.name} {data.patient?.hospitalId && <span className="text-muted">· {data.patient.hospitalId}</span>}</td></tr>
                  <tr><th className="text-muted fw-normal">Issued on</th><td>{fmt(data.issuedOn)}</td></tr>
                  {data.updatedOn && <tr><th className="text-muted fw-normal">Last updated</th><td>{fmt(data.updatedOn)}</td></tr>}
                </tbody>
              </table>

              {data.medicines.length > 0 ? (
                <>
                  <h6>Medicines</h6>
                  <ul className="list-group mb-2">
                    {data.medicines.map((m, i) => (
                      <li key={i} className="list-group-item d-flex justify-content-between align-items-center">
                        <span>
                          {m.name} <span className="text-muted">× {m.quantity}</span>
                        </span>
                        <span className={`badge bg-${m.dispensed ? "secondary" : "success"}`}>
                          {m.dispensed ? "Already given by hospital" : "Not yet given"}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <small className="text-muted">Make sure the medicines on the paper match this list.</small>
                </>
              ) : (
                <p className="text-muted mb-0">No medicines on this prescription.</p>
              )}
            </>
          )}
        </div>
        <div className="px-4 pb-4">
          <Link to="/" className="small">← {HOSPITAL.name} home</Link>
        </div>
      </div>
    </div>
  );
};

export default VerifyPrescription;
