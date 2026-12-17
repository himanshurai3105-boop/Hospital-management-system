import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import api from "../../services/api";
import Navbar from "../../components/Navbar";
import { getBestPosition } from "../../utils/location";
import { fmtTime, fmtHours, todayYmd, thisMonth } from "../../utils/attendanceFormat";

const STATUS = {
  present: ["Present", "success"],
  in: ["Checked in", "info"],
  leave: ["On leave", "secondary"],
  absent: ["Absent", "danger"],
};
const roleText = (u) =>
  u.role === "doctor" ? `Doctor${u.specialization ? ` · ${u.specialization}` : ""}` : u.role === "staff" ? (u.staffType || "staff").replace(/_/g, " ") : u.role;

// ---------- Din ki list ----------
const DayTab = () => {
  const [date, setDate] = useState(todayYmd());
  const [data, setData] = useState(null);
  const [manualFor, setManualFor] = useState(null);
  const [form, setForm] = useState({ in: "09:00", out: "", note: "" });
  const [filter, setFilter] = useState("all");

  const load = useCallback(() => {
    api.get("/attendance/day", { params: { date } }).then((r) => setData(r.data)).catch(() => setData(false));
  }, [date]);
  useEffect(() => {
    load();
  }, [load]);

  const saveManual = async (e) => {
    e.preventDefault();
    try {
      await api.post("/attendance/manual", { userId: manualFor._id, date, ...form });
      toast.success(`Attendance saved for ${manualFor.name}`);
      setManualFor(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save");
    }
  };

  const rows = data ? data.rows.filter((r) => filter === "all" || r.status === filter || (filter === "present" && r.status === "in")) : [];
  return (
    <>
      <div className="d-flex flex-wrap gap-2 align-items-center mb-3">
        <input type="date" className="form-control w-auto" value={date} max={todayYmd()} onChange={(e) => e.target.value && setDate(e.target.value)} />
        {data && (
          <div className="btn-group btn-group-sm flex-wrap" role="group">
            {[["all", `All ${data.summary.total}`], ["present", `Present ${data.summary.present}`], ["absent", `Absent ${data.summary.absent}`], ["leave", `On leave ${data.summary.leave}`]].map(([k, l]) => (
              <button key={k} type="button" className={`btn ${filter === k ? "btn-primary" : "btn-outline-primary"}`} onClick={() => setFilter(k)}>{l}</button>
            ))}
          </div>
        )}
      </div>

      {data === null ? (
        <p className="text-muted">Loading…</p>
      ) : data === false ? (
        <p className="text-danger">Could not load attendance.</p>
      ) : (
        <div className="table-responsive">
          <table className="table align-middle">
            <thead className="table-light">
              <tr><th>Name</th><th>Status</th><th>In</th><th>Out</th><th>Hours</th><th>Distance</th><th /></tr>
            </thead>
            <tbody>
              {rows.map(({ user: u, record: r, status, leaveType }) => (
                <tr key={u._id}>
                  <td>
                    <div className="fw-semibold">{u.role === "doctor" ? `Dr. ${u.name}` : u.name}</div>
                    <small className="text-muted text-capitalize">{roleText(u)}</small>
                  </td>
                  <td>
                    <span className={`badge bg-${STATUS[status][1]}`}>{STATUS[status][0]}{status === "leave" && leaveType ? ` (${leaveType})` : ""}</span>
                    {r?.manual && <span className="badge bg-light text-dark ms-1" title={r.note}>Manual</span>}
                  </td>
                  <td>{fmtTime(r?.checkIn?.at)}</td>
                  <td>{r ? (r.checkOut ? fmtTime(r.checkOut.at) : <span className="text-muted">-</span>) : "-"}</td>
                  <td>{fmtHours(r?.minutes)}</td>
                  <td>{r?.checkIn?.distance != null ? `${r.checkIn.distance} m` : "-"}</td>
                  <td className="text-end">
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { setManualFor(u); setForm({ in: "09:00", out: "", note: "" }); }}>
                      {r ? "Edit" : "Mark present"}
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={7} className="text-muted text-center py-4">Nobody in this list.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {manualFor && (
        <div className="card border-primary mt-3">
          <form className="card-body" onSubmit={saveManual}>
            <h6>Mark attendance by hand: {manualFor.name} ({date})</h6>
            <p className="small text-muted">Use this only when someone could not check in from their phone (for example, the GPS did not work).</p>
            <div className="row g-2">
              <div className="col-6 col-md-3"><label className="form-label small">Check-in</label><input type="time" className="form-control" required value={form.in} onChange={(e) => setForm({ ...form, in: e.target.value })} /></div>
              <div className="col-6 col-md-3"><label className="form-label small">Check-out (optional)</label><input type="time" className="form-control" value={form.out} onChange={(e) => setForm({ ...form, out: e.target.value })} /></div>
              <div className="col-12 col-md-6"><label className="form-label small">Reason</label><input className="form-control" required maxLength={200} placeholder="Phone GPS not working" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
            </div>
            <div className="mt-3 d-flex gap-2">
              <button className="btn btn-primary">Save</button>
              <button type="button" className="btn btn-outline-secondary" onClick={() => setManualFor(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};

// ---------- Mahine ki report ----------
const MonthTab = () => {
  const [month, setMonth] = useState(thisMonth());
  const [data, setData] = useState(null);
  useEffect(() => {
    api.get("/attendance/month", { params: { month } }).then((r) => setData(r.data)).catch(() => setData(false));
  }, [month]);

  const downloadCsv = () => {
    const lines = [["Name", "Role", "Days present", "Total hours", "Days without check-out", "Marked by admin"]];
    for (const r of data.rows) lines.push([r.user.name, roleText(r.user), r.days, (r.minutes / 60).toFixed(1), r.noCheckout, r.manual]);
    const csv = lines.map((l) => l.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `attendance-${month}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <div className="d-flex flex-wrap gap-2 align-items-center mb-3">
        <input type="month" className="form-control w-auto" value={month} max={thisMonth()} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        {data && <button type="button" className="btn btn-outline-primary btn-sm ms-auto" onClick={downloadCsv}>Download for Excel (CSV)</button>}
      </div>
      {data === null ? (
        <p className="text-muted">Loading…</p>
      ) : data === false ? (
        <p className="text-danger">Could not load the report.</p>
      ) : (
        <div className="table-responsive">
          <table className="table align-middle">
            <thead className="table-light">
              <tr><th>Name</th><th>Days present</th><th>Total hours</th><th>No check-out</th><th>Marked by admin</th></tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.user._id}>
                  <td>
                    <div className="fw-semibold">{r.user.role === "doctor" ? `Dr. ${r.user.name}` : r.user.name}</div>
                    <small className="text-muted text-capitalize">{roleText(r.user)}</small>
                  </td>
                  <td>{r.days}</td>
                  <td>{fmtHours(r.minutes)}</td>
                  <td>{r.noCheckout || "-"}</td>
                  <td>{r.manual || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

// ---------- Hospital ki location ----------
const SettingsTab = () => {
  const [f, setF] = useState({ lat: "", lng: "", radius: 100, maxAccuracy: 100 });
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api.get("/attendance/settings").then((r) => setF({ lat: r.data.lat ?? "", lng: r.data.lng ?? "", radius: r.data.radius ?? 100, maxAccuracy: r.data.maxAccuracy ?? 100 })).catch(() => {});
  }, []);

  const useHere = async () => {
    setBusy(true);
    setHint("Finding your location… stand inside the hospital, near the main entrance.");
    try {
      const p = await getBestPosition({ goodEnough: 15, maxWait: 15000 });
      setF((x) => ({ ...x, lat: p.lat.toFixed(6), lng: p.lng.toFixed(6) }));
      setHint(`Location found (accurate to about ±${Math.round(p.accuracy)} m). Check it on the map, then press Save.`);
    } catch (e) {
      setHint(e.message);
    } finally {
      setBusy(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.put("/attendance/settings", { lat: Number(f.lat), lng: Number(f.lng), radius: Number(f.radius), maxAccuracy: Number(f.maxAccuracy) });
      toast.success("Hospital location saved");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save");
    }
  };

  const mapUrl = f.lat && f.lng ? `https://www.google.com/maps?q=${f.lat},${f.lng}` : null;
  return (
    <form onSubmit={save} style={{ maxWidth: 640 }}>
      <p className="text-muted">
        Staff and doctors can check in only when their phone is within this distance of the hospital. The easiest way: stand inside the
        hospital with your phone and press "Use my current location".
      </p>
      <button type="button" className="btn btn-primary mb-2" disabled={busy} onClick={useHere}>
        {busy ? "Finding location…" : "Use my current location"}
      </button>
      {hint && <p className="small mb-3">{hint}</p>}
      <div className="row g-2">
        <div className="col-6"><label className="form-label">Latitude</label><input className="form-control" required inputMode="decimal" value={f.lat} onChange={(e) => setF({ ...f, lat: e.target.value })} /></div>
        <div className="col-6"><label className="form-label">Longitude</label><input className="form-control" required inputMode="decimal" value={f.lng} onChange={(e) => setF({ ...f, lng: e.target.value })} /></div>
        <div className="col-6">
          <label className="form-label">Allowed distance (metres)</label>
          <input type="number" className="form-control" min={20} max={1000} required value={f.radius} onChange={(e) => setF({ ...f, radius: e.target.value })} />
          <small className="text-muted">100 m covers the hospital building and its gate area. Make it larger for a big campus.</small>
        </div>
        <div className="col-6">
          <label className="form-label">Reject if phone location is worse than (± metres)</label>
          <input type="number" className="form-control" min={20} max={500} required value={f.maxAccuracy} onChange={(e) => setF({ ...f, maxAccuracy: e.target.value })} />
          <small className="text-muted">Stops check-ins when the phone only knows a rough area.</small>
        </div>
      </div>
      <div className="d-flex gap-2 mt-3">
        <button className="btn btn-success">Save</button>
        {mapUrl && <a className="btn btn-outline-secondary" href={mapUrl} target="_blank" rel="noreferrer">See on Google Maps</a>}
      </div>
    </form>
  );
};

const TABS = { day: "Daily", month: "Monthly report", settings: "Hospital location" };

const AttendanceAdmin = () => {
  const [tab, setTab] = useState("day");
  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5">
        <h3 className="mb-3">Staff attendance</h3>
        <ul className="nav nav-pills mb-4">
          {Object.entries(TABS).map(([k, l]) => (
            <li className="nav-item" key={k}>
              <button type="button" className={`nav-link ${tab === k ? "active" : ""}`} onClick={() => setTab(k)}>{l}</button>
            </li>
          ))}
        </ul>
        {tab === "day" && <DayTab />}
        {tab === "month" && <MonthTab />}
        {tab === "settings" && <SettingsTab />}
      </div>
    </>
  );
};

export default AttendanceAdmin;
