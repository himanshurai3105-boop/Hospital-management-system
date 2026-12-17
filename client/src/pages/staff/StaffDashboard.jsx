import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import DashboardHero from "../../components/DashboardHero";
import Navbar from "../../components/Navbar";
import AttendanceCard from "../../components/AttendanceCard";

const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const StaffDashboard = () => {
  const { user } = useAuth();
  const [salaries, setSalaries] = useState([]);

  useEffect(() => {
    const fetchSalaries = async () => {
      try {
        const res = await api.get("/salary/my");
        setSalaries(res.data);
      } catch (error) {
        console.error(error);
      }
    };
    fetchSalaries();
  }, []);

  return (
    <>
      <Navbar />

      <div className="container mt-4">
        <DashboardHero icon="🧑‍⚕️" title="Staff Portal" subtitle={`Welcome back, ${user?.name || ""}.`} />
        <AttendanceCard />
        <h3 className="mb-4">Welcome, {user?.name}</h3>

        <h5 className="mb-3">My Salary History</h5>
        {salaries.length === 0 ? (
          <p className="text-muted">No salary records yet.</p>
        ) : (
          <div className="table-responsive">
            <table className="table table-bordered align-middle">
              <thead className="table-light">
                <tr><th>Month</th><th>Amount</th><th>Status</th><th>Paid Date</th></tr>
              </thead>
              <tbody>
                {salaries.map((s) => (
                  <tr key={s._id}>
                    <td>{months[s.month - 1]} {s.year}</td>
                    <td>₹{s.amount}</td>
                    <td><span className={`badge bg-${s.status === "paid" ? "success" : "warning"}`}>{s.status}</span></td>
                    <td>{s.paidDate ? new Date(s.paidDate).toLocaleDateString() : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
};

export default StaffDashboard;