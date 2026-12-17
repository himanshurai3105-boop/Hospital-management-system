import { useCallback, useEffect, useState } from "react";
import api from "../services/api";
import Navbar from "../components/Navbar";
import AttendanceCard from "../components/AttendanceCard";
import { fmtTime, fmtHours, fmtDay, thisMonth } from "../utils/attendanceFormat";

// Doctor / reception / staff: apni haazri, mahine ke hisaab se
const MyAttendance = () => {
  const [month, setMonth] = useState(thisMonth());
  const [data, setData] = useState(null);

  const load = useCallback(() => {
    api.get("/attendance/me", { params: { month } }).then((r) => setData(r.data)).catch(() => setData(false));
  }, [month]);
  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5" style={{ maxWidth: 900 }}>
        <h3 className="mb-3">My attendance</h3>
        {data && month === thisMonth() && <AttendanceCard data={data} onChange={load} showLink={false} />}
        {!data || month !== thisMonth() ? <AttendanceCard showLink={false} /> : null}

        <div className="card shadow-sm">
          <div className="card-body">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h5 className="mb-0">Month</h5>
              <input type="month" className="form-control w-auto" value={month} max={thisMonth()} onChange={(e) => e.target.value && setMonth(e.target.value)} />
            </div>
            {data === null ? (
              <p className="text-muted">Loading…</p>
            ) : data === false ? (
              <p className="text-danger">Could not load your attendance.</p>
            ) : (
              <>
                <div className="att-stats mb-3">
                  <div><b>{data.totals.days}</b><span>days present</span></div>
                  <div><b>{fmtHours(data.totals.minutes)}</b><span>total hours</span></div>
                </div>
                {data.records.length === 0 ? (
                  <p className="text-muted mb-0">No attendance in this month.</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table align-middle mb-0">
                      <thead><tr><th>Date</th><th>In</th><th>Out</th><th>Hours</th><th /></tr></thead>
                      <tbody>
                        {data.records.map((r) => (
                          <tr key={r._id}>
                            <td>{fmtDay(r.date)}</td>
                            <td>{fmtTime(r.checkIn?.at)}</td>
                            <td>{r.checkOut ? fmtTime(r.checkOut.at) : <span className="text-warning">No check-out</span>}</td>
                            <td>{fmtHours(r.minutes)}</td>
                            <td>{r.manual && <span className="badge bg-secondary" title={r.note}>Marked by admin</span>}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default MyAttendance;
