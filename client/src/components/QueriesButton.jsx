import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

// Reception ke header mein: naye patient messages ki ginti ke saath "Queries"
const QueriesButton = ({ to = "/reception/queries", className = "btn btn-outline-light btn-sm me-2" }) => {
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = () => api.get("/inquiries/stats").then((r) => alive && setN(r.data?.new || 0)).catch(() => {});
    load();
    const t = setInterval(load, 60000);
    window.addEventListener("queries-changed", load);
    return () => {
      alive = false;
      clearInterval(t);
      window.removeEventListener("queries-changed", load);
    };
  }, []);
  return (
    <Link to={to} className={className}>
      💬 Queries{n > 0 && <span className="badge bg-danger ms-1">{n}</span>}
    </Link>
  );
};

export default QueriesButton;
