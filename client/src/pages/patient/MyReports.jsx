import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import Navbar from "../../components/Navbar";
import { openRxPdf } from "../../utils/labPdf";
import { fmtDate as fmt, followUpInfo, bookFollowUpLink } from "../../utils/followUp";
import ForBadge from "../../components/ForBadge";


const MyReports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState(null);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const res = await api.get("/reports/my");
        setReports(res.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  const download = async (id) => {
    setOpening(id);
    try {
      await openRxPdf(id);
    } catch {
      toast.error("Could not open the prescription");
    } finally {
      setOpening(null);
    }
  };

  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5">
        <h3 className="mb-4">My Medical Reports</h3>
        {loading ? (
          <div className="row g-3">
            {[1, 2].map((i) => (
              <div className="col-md-6" key={i}>
                <div className="card p-3 placeholder-glow">
                  <span className="placeholder col-5 mb-2" />
                  <span className="placeholder col-10 mb-1" />
                  <span className="placeholder col-8" />
                </div>
              </div>
            ))}
          </div>
        ) : reports.length === 0 ? (
          <p className="text-muted">No reports yet.</p>
        ) : (
          <div className="row g-3">
            {reports.map((r) => {
              const fu = r.followUpDate ? followUpInfo(r.followUpDate) : null;
              const labs = (r.labOrders || []).filter((o) => o.status !== "cancelled");
              return (
                <div className="col-md-6" key={r._id}>
                  <div className="card shadow-sm p-3 h-100">
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <div>
                        <h6 className="mb-0">
                          Dr. {r.doctor?.name} <span className="text-muted fw-normal">({r.doctor?.specialization})</span>
                        </h6>
                        <small className="text-muted">{fmt(r.createdAt)}</small>
                        <ForBadge item={r} className="d-block mt-1" />
                      </div>
                      <button
                        className="btn btn-sm btn-outline-primary text-nowrap"
                        onClick={() => download(r._id)}
                        disabled={opening === r._id}
                      >
                        {opening === r._id ? "Opening…" : "📄 Prescription"}
                      </button>
                    </div>

                    <p className="mb-1 mt-2"><strong>Diagnosis:</strong> {r.diagnosis}</p>
                    {r.prescription && <p className="mb-1"><strong>Advice:</strong> {r.prescription}</p>}
                    {r.notes && <p className="mb-1 text-muted"><strong>Notes:</strong> {r.notes}</p>}

                    {r.prescribedMedicines?.length > 0 && (
                      <p className="mb-1 small">
                        <strong>Medicines:</strong>{" "}
                        {r.prescribedMedicines.map((m) => `${m.medicine?.name || "Medicine"} × ${m.quantity}`).join(", ")}
                      </p>
                    )}
                    {labs.length > 0 && (
                      <p className="mb-1 small">
                        <strong>Lab tests:</strong> {labs.map((o) => o.testName).join(", ")}
                      </p>
                    )}

                    {fu && (
                      <div className="d-flex align-items-center flex-wrap gap-2 mt-2 pt-2 border-top">
                        <span className={`badge bg-${fu.color}`}>📅 {fu.text}</span>
                        {fu.upcoming && r.doctor?._id && (
                          <Link to={bookFollowUpLink(r.doctor, r.forMember?.member)} className="btn btn-sm btn-success ms-auto">
                            Book follow-up
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};

export default MyReports;
