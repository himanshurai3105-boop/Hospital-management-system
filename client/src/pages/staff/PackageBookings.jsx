import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import api from "../../services/api";
import Navbar from "../../components/Navbar";
import { relationLabel } from "../../utils/patientLabel";

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const STATUS = {
  booked: ["Booked", "primary"],
  sample_collected: ["Sample collected", "info"],
  completed: ["Completed", "success"],
  cancelled: ["Cancelled", "secondary"],
  no_show: ["No show", "warning"],
};
// Kis status se aage kya ho sakta hai (server bhi yahi maanta hai)
const ACTIONS = {
  booked: [["sample_collected", "Sample collected", "btn-success"], ["no_show", "No show", "btn-outline-warning"]],
  sample_collected: [["completed", "Mark completed", "btn-primary"]],
  no_show: [["booked", "Undo no show", "btn-outline-secondary"]],
};

// Reception / lab ke liye: kis din kaun check-up ke liye aa raha hai
const PackageBookings = () => {
  const [date, setDate] = useState(today());
  const [data, setData] = useState({ date: null, bookings: [] });
  const [busy, setBusy] = useState(null);

  const load = (d) =>
    api
      .get("/packages/bookings", { params: { date: d } })
      .then((r) => setData({ date: d, bookings: r.data.bookings || [] }))
      .catch((e) => {
        toast.error(e.response?.data?.message || "Could not load bookings");
        setData({ date: d, bookings: [] });
      });

  useEffect(() => {
    load(date);
  }, [date]);

  const act = async (b, status) => {
    setBusy(b._id);
    try {
      await api.put(`/packages/bookings/${b._id}/status`, { status });
      toast.success("Updated");
      load(date);
    } catch (e) {
      toast.error(e.response?.data?.message || "Could not update");
    } finally {
      setBusy(null);
    }
  };

  const rows = data.date === date ? data.bookings : null;
  const bySlot = {};
  for (const b of rows || []) (bySlot[b.slotLabel] = bySlot[b.slotLabel] || []).push(b);

  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5">
        <div className="d-flex justify-content-between align-items-end flex-wrap gap-2 mb-3">
          <div>
            <h3 className="mb-1">Health check-up bookings</h3>
            <p className="text-muted mb-0">Patients coming for packages, by sample collection slot.</p>
          </div>
          <div className="d-flex gap-2 align-items-end">
            <div>
              <label className="form-label small mb-1" htmlFor="pb-date">Date</label>
              <input id="pb-date" type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value || today())} />
            </div>
            <button className="btn btn-outline-secondary" onClick={() => setDate(today())}>Today</button>
          </div>
        </div>

        {rows === null ? (
          <p>Loading…</p>
        ) : rows.length === 0 ? (
          <div className="card p-4 text-center text-muted">No check-ups booked for this date.</div>
        ) : (
          Object.entries(bySlot).map(([label, list]) => (
            <div key={label} className="mb-4">
              <h6 className="text-muted">{label} · {list.filter((b) => b.status !== "cancelled").length} patient(s)</h6>
              <div className="table-responsive">
                <table className="table table-hover align-middle bg-white">
                  <thead>
                    <tr>
                      <th>Patient</th>
                      <th>Package</th>
                      <th>Phone</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((b) => {
                      const [s, color] = STATUS[b.status] || [b.status, "secondary"];
                      const fm = b.forMember?.name ? b.forMember : null;
                      return (
                        <tr key={b._id}>
                          <td>
                            <strong>{fm ? fm.name : b.patient?.name}</strong>
                            <div className="small text-muted">
                              {(fm ? [fm.age != null ? `${fm.age} yrs` : "", fm.gender] : [b.patient?.age != null ? `${b.patient.age} yrs` : "", b.patient?.gender])
                                .filter(Boolean)
                                .join(", ")}
                              {fm && ` · ${relationLabel(fm.relation)} of ${b.patient?.name}`}
                              {b.patient?.hospitalId && ` · ${b.patient.hospitalId}`}
                            </div>
                          </td>
                          <td>
                            {b.snapshot?.name}
                            <div className="small text-muted">{b.snapshot?.tests?.length || 0} tests · ₹{b.amountPaid}</div>
                          </td>
                          <td>{b.patient?.phone ? <a href={`tel:${b.patient.phone}`}>{b.patient.phone}</a> : "-"}</td>
                          <td><span className={`badge bg-${color}`}>{s}</span></td>
                          <td className="text-end">
                            {(ACTIONS[b.status] || []).map(([to, l, cls]) => (
                              <button key={to} className={`btn btn-sm ${cls} ms-1`} disabled={busy === b._id} onClick={() => act(b, to)}>
                                {l}
                              </button>
                            ))}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
};

export default PackageBookings;
