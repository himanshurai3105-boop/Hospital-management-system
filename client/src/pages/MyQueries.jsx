import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import Navbar from "../components/Navbar";

const STATUS = {
  new: { label: "Received", color: "secondary" },
  in_progress: { label: "In progress", color: "warning text-dark" },
  resolved: { label: "Resolved", color: "success" },
};

const fmt = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "-");

const MyQueries = () => {
  const [items, setItems] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/inquiries/my");
        setItems(res.data);
      } catch (e) {
        setItems([]);
      }
    })();
  }, []);

  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5" style={{ maxWidth: "800px" }}>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h3 className="mb-0">My Queries</h3>
          <Link to="/contact" className="btn btn-primary btn-sm">+ Ask a question</Link>
        </div>

        {items === null && <p>Loading...</p>}
        {items && items.length === 0 && (
          <p className="text-muted">You have not sent any query yet. Questions you send while logged in appear here with our reply.</p>
        )}

        {items?.map((it) => {
          const st = STATUS[it.status] || STATUS.new;
          return (
            <div key={it._id} className="card shadow-sm p-3 mb-3">
              <div className="d-flex justify-content-between flex-wrap gap-2">
                <div>
                  <h6 className="mb-0">{it.subject}</h6>
                  <small className="text-muted">{it.reference} · {fmt(it.createdAt)}</small>
                </div>
                <span className={`badge bg-${st.color} align-self-start`}>{st.label}</span>
              </div>
              <p className="mt-2 mb-2" style={{ whiteSpace: "pre-wrap" }}>{it.message}</p>
              {it.reply && (
                <div className="alert alert-success small mb-0">
                  <strong>Reply from the hospital ({fmt(it.repliedAt)}):</strong>
                  <br />
                  <span style={{ whiteSpace: "pre-wrap" }}>{it.reply}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
};

export default MyQueries;