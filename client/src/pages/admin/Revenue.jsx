import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell,
} from "recharts";
import api from "../../services/api";
import Navbar from "../../components/Navbar";
import DashboardHero from "../../components/DashboardHero";

const SERIES = [
  { key: "consultation", label: "Consultations", color: "#0d6efd" },
  { key: "pharmacy", label: "Pharmacy counter", color: "#20c997" },
  { key: "medicineOrders", label: "Medicine orders", color: "#6f42c1" },
  { key: "rooms", label: "Rooms & beds", color: "#fd7e14" },
];
const COLOR = Object.fromEntries(SERIES.map((s) => [s.key, s.color]));
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const inr = (n) => `₹${Math.round(n || 0).toLocaleString("en-IN")}`;
const shortInr = (n) => (n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : n >= 1000 ? `₹${(n / 1000).toFixed(1)}k` : `₹${Math.round(n)}`);
const shortDate = (s) => new Date(`${s}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

const Kpi = ({ title, data, accent }) => (
  <div className="col-6 col-lg-3">
    <div className="card shadow-sm p-3 h-100" style={{ borderTop: `4px solid ${accent}` }}>
      <small className="text-muted">{title}</small>
      <h3 className="mb-1 mt-1">{inr(data.net)}</h3>
      <small className="text-muted">
        Collected {inr(data.gross)}
        {data.refunds > 0 && <span className="text-danger"> · Refunded {inr(data.refunds)}</span>}
      </small>
    </div>
  </div>
);

// Din x ghanta: kab sabse zyada booking hoti hai
const Heatmap = ({ cells }) => {
  const map = {};
  let max = 0;
  for (const c of cells) {
    map[`${c.dow}-${c.hour}`] = c.count;
    max = Math.max(max, c.count);
  }
  const hours = Array.from({ length: 24 }, (_, h) => h);
  return (
    <div className="table-responsive">
      <table className="mb-0 w-100" style={{ borderCollapse: "separate", borderSpacing: 3, fontSize: 11, minWidth: 640, tableLayout: "fixed" }}>
        <thead>
          <tr>
            <th style={{ width: 40 }} />
            {hours.map((h) => (
              <th key={h} className="text-muted fw-normal text-start">
                {h % 3 === 0 ? `${h % 12 || 12}${h < 12 ? "a" : "p"}` : ""}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DAYS.map((d, i) => (
            <tr key={d}>
              <td className="text-muted pe-2">{d}</td>
              {hours.map((h) => {
                const n = map[`${i + 1}-${h}`] || 0;
                const a = max ? n / max : 0;
                return (
                  <td
                    key={h}
                    title={`${d} ${h}:00 — ${n} booking(s)`}
                    style={{ height: 24, borderRadius: 4, background: n ? `rgba(13,110,253,${0.12 + a * 0.88})` : "#f1f3f5" }}
                  />
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const downloadCsv = (data) => {
  const head = ["Date", ...SERIES.map((s) => s.label), "Total"];
  const lines = data.daily.map((d) => [d.date, ...SERIES.map((s) => d[s.key]), d.total].join(","));
  const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `revenue_${data.range.from}_to_${data.range.to}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
};

const Revenue = () => {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    api
      .get("/admin/revenue", { params: { days } })
      .then((res) => alive && setData(res.data))
      .catch((e) => toast.error(e.response?.data?.message || "Could not load revenue"))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [days]);

  const changeDays = (d) => {
    setLoading(true);
    setDays(d);
  };

  const methodData = data
    ? [
        { name: "Online", value: data.methods.online, color: "#0d6efd" },
        { name: "Cash", value: data.methods.cash, color: "#198754" },
      ].filter((m) => m.value > 0)
    : [];

  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5">
        <DashboardHero icon="📈" title="Revenue" subtitle="Money collected, refunds, top doctors and busy hours.">
          <div className="d-flex flex-wrap gap-2 mt-2">
            {[7, 30, 90, 365].map((d) => (
              <button
                key={d}
                className={`btn btn-sm ${days === d ? "btn-light" : "btn-outline-light"}`}
                onClick={() => changeDays(d)}
              >
                {d === 365 ? "1 year" : `${d} days`}
              </button>
            ))}
            {data && (
              <button className="btn btn-sm btn-outline-light ms-auto" onClick={() => downloadCsv(data)}>
                ⬇ Download CSV
              </button>
            )}
          </div>
        </DashboardHero>

        {loading && !data ? (
          <div className="row g-3">
            {[1, 2, 3, 4].map((i) => (
              <div className="col-6 col-lg-3" key={i}>
                <div className="card p-3 placeholder-glow" style={{ height: 110 }}>
                  <span className="placeholder col-6 mb-2" />
                  <span className="placeholder col-8 placeholder-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : !data ? (
          <p className="text-muted">No data.</p>
        ) : (
          <div style={{ opacity: loading ? 0.5 : 1, transition: "opacity .2s" }}>
            <div className="row g-3 mb-4">
              <Kpi title="Today" data={data.kpis.today} accent="#0d6efd" />
              <Kpi title="Last 7 days" data={data.kpis.week} accent="#20c997" />
              <Kpi title="This month" data={data.kpis.month} accent="#6f42c1" />
              <div className="col-6 col-lg-3">
                <div className="card shadow-sm p-3 h-100" style={{ borderTop: "4px solid #dc3545" }}>
                  <small className="text-muted">Cancellation rate ({days}d)</small>
                  <h3 className="mb-1 mt-1">{data.appointments.cancellationRate}%</h3>
                  <small className="text-muted">
                    {data.appointments.cancelled} of {data.appointments.total} bookings · {data.totals.refundCount} refunds
                  </small>
                </div>
              </div>
            </div>

            <div className="card shadow-sm p-3 mb-4">
              <div className="d-flex justify-content-between align-items-baseline flex-wrap">
                <h5 className="mb-0">Daily collection</h5>
                <small className="text-muted">
                  {inr(data.totals.gross)} collected − {inr(data.totals.refunds)} refunded ={" "}
                  <strong className="text-dark">{inr(data.totals.net)} net</strong>
                </small>
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={data.daily} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={shortDate} minTickGap={20} fontSize={12} />
                  <YAxis tickFormatter={shortInr} fontSize={12} width={60} />
                  <Tooltip formatter={(v) => inr(v)} labelFormatter={shortDate} />
                  <Legend />
                  {SERIES.map((s) => (
                    <Area key={s.key} type="monotone" dataKey={s.key} name={s.label} stackId="1" stroke={s.color} fill={s.color} fillOpacity={0.35} />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="row g-3 mb-4">
              <div className="col-lg-7">
                <div className="card shadow-sm p-3 h-100">
                  <h5>Top doctors by consultation revenue</h5>
                  {data.byDoctor.length === 0 ? (
                    <p className="text-muted mb-0">No paid consultations in this period.</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={Math.max(220, data.byDoctor.length * 34)}>
                      <BarChart data={data.byDoctor} layout="vertical" margin={{ left: 10, right: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                        <XAxis type="number" tickFormatter={shortInr} fontSize={12} />
                        <YAxis type="category" dataKey="name" width={130} fontSize={12} />
                        <Tooltip formatter={(v, n, p) => [`${inr(v)} (${p.payload.count} patients)`, p.payload.specialization || "Revenue"]} />
                        <Bar dataKey="amount" fill="#0d6efd" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
              <div className="col-lg-5">
                <div className="card shadow-sm p-3 h-100">
                  <h5>Where the money comes from</h5>
                  {data.bySource.map((s) => {
                    const pct = data.totals.gross ? (s.amount / data.totals.gross) * 100 : 0;
                    return (
                      <div key={s.key} className="mb-2">
                        <div className="d-flex justify-content-between small">
                          <span>{s.label}</span>
                          <strong>{inr(s.amount)}</strong>
                        </div>
                        <div className="progress" style={{ height: 8 }}>
                          <div className="progress-bar" style={{ width: `${pct}%`, background: COLOR[s.key] }} />
                        </div>
                      </div>
                    );
                  })}
                  <h6 className="mt-3 mb-0">Online vs cash</h6>
                  {methodData.length === 0 ? (
                    <p className="text-muted small mb-0">No payments yet.</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={170}>
                      <PieChart>
                        <Pie data={methodData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={70} paddingAngle={2}>
                          {methodData.map((m) => (
                            <Cell key={m.name} fill={m.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v) => inr(v)} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>

            <div className="card shadow-sm p-3">
              <h5 className="mb-1">Busiest booking times</h5>
              <small className="text-muted d-block mb-3">Darker = more appointments booked in that hour (last {days} days)</small>
              <Heatmap cells={data.heatmap} />
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default Revenue;
