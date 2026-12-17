import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../services/api";
import { getBestPosition } from "../utils/location";
import { fmtTime, fmtHours } from "../utils/attendanceFormat";


// Doctor / reception / staff: aaj ki haazri. Sirf hospital ke paas (admin ki set doori) chalti hai.
const AttendanceCard = ({ data: given, onChange, showLink = true }) => {
  const [own, setOwn] = useState(null);
  const [busy, setBusy] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const data = given || own;

  const load = useCallback(() => api.get("/attendance/me").then((r) => setOwn(r.data)).catch(() => setOwn(false)), []);
  useEffect(() => {
    if (!given) load();
  }, [given, load]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);

  const punch = async (kind) => {
    setBusy("Finding your location…");
    try {
      const pos = await getBestPosition();
      setBusy(kind === "in" ? "Checking in…" : "Checking out…");
      const r = await api.post(`/attendance/${kind === "in" ? "check-in" : "check-out"}`, pos);
      toast.success(r.data.message);
      if (onChange) onChange();
      else load();
    } catch (e) {
      toast.error(e.response?.data?.message || e.message || "Something went wrong", { autoClose: 8000 });
    } finally {
      setBusy("");
    }
  };

  if (data === null) return null;
  if (data === false) return null;

  const open = data.open;
  const today = data.todayRecord;
  const runMin = open ? Math.max(0, Math.round((now - new Date(open.checkIn.at)) / 60000)) : 0;

  let body;
  if (!data.locationSet) {
    body = <p className="mb-0 text-muted small">Attendance will start once the admin sets the hospital location.</p>;
  } else if (open) {
    body = (
      <div className="att-card__row">
        <div>
          <div className="att-card__state att-card__state--in">Checked in at {fmtTime(open.checkIn.at)}</div>
          <small className="text-muted">
            {fmtHours(runMin)} so far{open.checkIn.distance != null ? ` · ${open.checkIn.distance} m from the hospital` : ""}
          </small>
        </div>
        <button type="button" className="btn btn-outline-primary" disabled={!!busy} onClick={() => punch("out")}>
          {busy || "Check out"}
        </button>
      </div>
    );
  } else if (today) {
    const min = today.checkOut ? Math.round((new Date(today.checkOut.at) - new Date(today.checkIn.at)) / 60000) : 0;
    body = (
      <div className="att-card__row">
        <div>
          <div className="att-card__state att-card__state--done">Done for today</div>
          <small className="text-muted">
            In {fmtTime(today.checkIn.at)} · Out {fmtTime(today.checkOut?.at)} · {fmtHours(min)}
          </small>
        </div>
      </div>
    );
  } else {
    body = (
      <div className="att-card__row">
        <div>
          <div className="att-card__state">Not checked in yet</div>
          <small className="text-muted">Works only within {data.radius} m of the hospital. Keep GPS on.</small>
        </div>
        <button type="button" className="btn btn-primary" disabled={!!busy} onClick={() => punch("in")}>
          {busy || "Check in"}
        </button>
      </div>
    );
  }

  return (
    <div className="card att-card shadow-sm mb-4">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h5 className="mb-0">Today's attendance</h5>
          {showLink && <Link to="/attendance" className="small">My attendance</Link>}
        </div>
        {body}
      </div>
    </div>
  );
};

export default AttendanceCard;
