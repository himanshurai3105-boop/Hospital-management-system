import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import api from "../services/api";

// Reception: jin patients ne "hospital par pay karunga" chuna tha, unki fees yahan se "Collected" karo
const CollectFees = () => {
  const [list, setList] = useState(null);
  const [busy, setBusy] = useState(null);

  const load = () =>
    api
      .get("/receptionist/appointments/today")
      .then((r) => setList((r.data || []).filter((a) => a.paymentMethod === "cash" && a.paymentStatus === "unpaid" && ["confirmed", "completed"].includes(a.status))))
      .catch(() => setList([]));

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);

  const collect = async (a) => {
    if (!window.confirm(`Collected ₹${a.doctor?.fees || 0} from ${a.patient?.name || "the patient"}?`)) return;
    setBusy(a._id);
    try {
      const r = await api.put(`/receptionist/appointments/${a._id}/collect-cash`);
      toast.success(r.data.message);
      load();
    } catch (e) {
      toast.error(e.response?.data?.message || "Could not update");
    } finally {
      setBusy(null);
    }
  };

  if (!list || !list.length) return null;
  return (
    <div className="card shadow-sm mb-4 border-warning">
      <div className="card-body">
        <h5 className="mb-1">Fees to collect today ({list.length})</h5>
        <p className="text-muted small mb-3">These patients booked online and chose to pay at the hospital.</p>
        <div className="table-responsive">
          <table className="table table-sm align-middle mb-0">
            <thead>
              <tr><th>Patient</th><th>Doctor</th><th>Visit</th><th>Fee</th><th /></tr>
            </thead>
            <tbody>
              {list.map((a) => (
                <tr key={a._id}>
                  <td>
                    {a.forMember?.name || a.patient?.name}
                    <div className="small text-muted">{a.patient?.hospitalId} {a.patient?.phone && `· ${a.patient.phone}`}</div>
                  </td>
                  <td>Dr. {a.doctor?.name}</td>
                  <td>{a.timeSlot}</td>
                  <td><strong>₹{a.doctor?.fees || 0}</strong></td>
                  <td className="text-end">
                    <button type="button" className="btn btn-sm btn-primary" disabled={busy === a._id} onClick={() => collect(a)}>
                      {busy === a._id ? "Saving..." : "Mark collected"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default CollectFees;
