import { useState, useEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getHomeLink } from "../utils/homeRoute";
import api from "../services/api";
import { useLang } from "../i18n/LangContext";
import LangToggle from "../i18n/LangToggle";
import { HOSPITAL } from "../config/hospitalInfo";

// Har role ka menu: seedha link ya group (children ke saath). badgeKey = ginti dikhane ke liye
const MENUS = {
  patient: [
    { label: "Dashboard", to: "/patient/dashboard" },
    { label: "Book Appointment", to: "/patient/book-appointment" },
    { label: "Live Queue", to: "/patient/my-queue" },
       {
      label: "History",
      children: [
        { label: "Appointments", to: "/patient/history" },
        { label: "Health Packages", to: "/patient/health-packages" },
        { label: "Refunds", to: "/patient/refunds" },
      ],
    },
    {
      label: "Health Records",
      children: [
        { label: "Health Timeline", to: "/patient/health-records" },
        { label: "My Family", to: "/patient/family" },
        { label: "My Reports", to: "/patient/reports" },
        { label: "Medicine History", to: "/patient/medicine-history" },
        { label: "My Checkups", to: "/patient/checkups" },
      ],
    },
    {
      label: "Rooms",
      children: [
        { label: "Rooms & Beds", to: "/patient/book-room" },
        { label: "My Rooms", to: "/patient/my-rooms" },
      ],
    },
    {
      label: "Feedback",
      children: [
        { label: "Give Feedback", to: "/patient/give-feedback" },
        { label: "My Reviews", to: "/patient/my-feedback" },
      ],
    },
    {
      label: "Help",
      children: [
        { label: "FAQ", to: "/faq" },
        { label: "Contact Us", to: "/contact" },
        { label: "My Queries", to: "/my-queries" },
      ],
    },
  ],
  doctor: [
    { label: "Today's Appointments", to: "/doctor/appointments" },
    { label: "My Leave", to: "/my-leave" },
    {
      label: "Patients",
      children: [
        { label: "My Patients", to: "/doctor/patients" },
        { label: "Patient History", to: "/doctor/patient-history" },
      ],
    },
    {
      label: "Reports",
      children: [
        { label: "Add Report", to: "/doctor/add-report" },
        { label: "My Reports", to: "/doctor/reports" },
        { label: "Rx Templates", to: "/doctor/templates" },
        { label: "Schedule Checkup", to: "/doctor/schedule-checkup" },
        { label: "Checkups", to: "/doctor/checkups" },
      ],
    },
    {
      label: "Rooms",
      children: [
        { label: "Request Room", to: "/doctor/request-room" },
        { label: "My Room Requests", to: "/doctor/my-room-requests" },
      ],
    },
    {
      label: "My Work",
      children: [
        { label: "My Attendance", to: "/attendance" },
        { label: "My Salary", to: "/doctor/salary" },
        { label: "My Shift", to: "/doctor/my-shift" },
      ],
    },
  ],
  admin: [
    { label: "Dashboard", to: "/admin/dashboard" },
    {
      label: "People",
      children: [
        { label: "Doctors", to: "/admin/doctors" },
        { label: "Doctor Insights", to: "/admin/doctor-insights" },
        { label: "Patients", to: "/admin/patients" },
        { label: "Receptionists", to: "/admin/receptionists" },
        { label: "Staff", to: "/admin/staff" },
      ],
    },
    { label: "Appointments", to: "/admin/appointments" },
    { label: "Queries", to: "/admin/queries", badgeKey: "queries" },
    { label: "Leaves", to: "/admin/leaves", badgeKey: "leaves" },
    { label: "Attendance", to: "/admin/attendance" },
    {
      label: "Hospital",
      children: [
        { label: "Rooms", to: "/admin/rooms" },
        { label: "Equipment", to: "/admin/equipment" },
        { label: "Medicines", to: "/admin/medicines" },
        { label: "Lab Tests", to: "/admin/lab-tests" },
        { label: "Health Packages", to: "/admin/packages" },
        { label: "Check-up Bookings", to: "/staff/checkups" },
        { label: "FAQ Manager", to: "/admin/faqs" },
      ],
    },
    {
      label: "Finance & Settings",
      children: [
        { label: "Revenue", to: "/admin/revenue" },
        { label: "Payroll", to: "/admin/payroll" },
        { label: "Refunds", to: "/admin/refunds" },
        { label: "Queue TV Screen", to: "/queue-display" },
        { label: "Shift Settings", to: "/admin/shift-settings" },
      ],
    },
  ],
};

const linkCls = ({ isActive }) => `nav-link-btn${isActive ? " active" : ""}`;
const subCls = ({ isActive }) => `nav-sub${isActive ? " active" : ""}`;

const Badge = ({ n }) => (n > 0 ? <span className="nav-badge">{n > 99 ? "99+" : n}</span> : null);

const NavGroup = ({ item, openKey, setOpenKey }) => {
  const { pathname } = useLocation();
  const isOpen = openKey === item.label;
  const active = item.children.some((c) => pathname.startsWith(c.to));

  return (
    <div className={`nav-group${isOpen ? " is-open" : ""}`}>
      <button
        type="button"
        className={`nav-link-btn${active ? " active" : ""}`}
        aria-expanded={isOpen}
        onClick={() => setOpenKey(isOpen ? null : item.label)}
      >
        <span>{item.label}</span>
        <span className="caret">▾</span>
      </button>
      <div className="nav-group-menu">
        {item.children.map((c) => (
          <NavLink key={c.to} to={c.to} className={subCls}>
            {c.label}
          </NavLink>
        ))}
      </div>
    </div>
  );
};

const Navbar = () => {
  const { user, logout } = useAuth();
  const { t } = useLang();
  // Hindi sirf patient ke menu ke liye (staff/doctor/admin ki screens English mein hain)
  const tr = user?.role === "patient" ? t : (x) => x;
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [openKey, setOpenKey] = useState(null);
  const [newQueries, setNewQueries] = useState(0);
  const [pendingLeaves, setPendingLeaves] = useState(0);
  const ref = useRef(null);

  // Page badalte hi menu band
  useEffect(() => {
    setOpen(false);
    setOpenKey(null);
  }, [pathname]);

  // Bahar click / tap par dropdown band
  useEffect(() => {
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpenKey(null);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("touchstart", onOutside);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("touchstart", onOutside);
    };
  }, []);

  // Admin: naye queries ki ginti (har 30 sec, tab wapas aane par, aur reply save hote hi)
    useEffect(() => {
    if (user?.role !== "admin" && user?.role !== "receptionist") {
      setNewQueries(0);
      setPendingLeaves(0);
      return undefined;
    }
    const isAdmin = user?.role === "admin";
    let alive = true;
    const load = async () => {
      if (document.hidden) return;
      // Reception sirf queries ki ginti dekhta hai; leaves admin ke liye
      const [q, l] = await Promise.allSettled([api.get("/inquiries/stats"), isAdmin ? api.get("/leaves/stats") : Promise.reject()]);
      if (!alive) return;
      if (q.status === "fulfilled") setNewQueries(q.value.data.new || 0);
      if (l.status === "fulfilled") setPendingLeaves(l.value.data.pending || 0);
    };
    load();
    const iv = setInterval(load, 30000);
    window.addEventListener("queries-changed", load);
    window.addEventListener("leaves-changed", load);
    document.addEventListener("visibilitychange", load);
    return () => {
      alive = false;
      clearInterval(iv);
      window.removeEventListener("queries-changed", load);
      window.removeEventListener("leaves-changed", load);
      document.removeEventListener("visibilitychange", load);
    };
  }, [user?.role]);

    const badgeFor = (item) => (item.badgeKey === "queries" ? newQueries : item.badgeKey === "leaves" ? pendingLeaves : 0);

  const home = getHomeLink(user);
  const rawItems =
    MENUS[user?.role] ||
    (user
      ? [
          { label: "Dashboard", to: home },
          ...(["receptionist", "staff"].includes(user.role)
            ? [
          ...(user?.role === "receptionist"
            ? [{ label: "Queries", to: "/reception/queries", badgeKey: "queries" }, { label: "Queue TV", to: "/queue-display" }]
            : []),
          { label: "Check-ups", to: "/staff/checkups" },
          { label: "My Leave", to: "/my-leave" },
          { label: "My Attendance", to: "/attendance" },
        ]
            : []),
        ]
      : []);
  const items = rawItems.map((i) => ({
    ...i,
    label: tr(i.label),
    children: i.children?.map((c) => ({ ...c, label: tr(c.label) })),
  }));

  return (
    <nav className="app-nav" ref={ref}>
      <div className="app-nav__inner">
        <Link className="app-nav__brand" to={home}>
          <img src="/logo.svg" alt="" /> {HOSPITAL.name}
        </Link>

        <button
          type="button"
          className={`app-nav__toggle${open ? " is-open" : ""}`}
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span className="bar" />
          <span className="bar" />
          <span className="bar" />
        </button>

        <div className={`app-nav__menu${open ? " is-open" : ""}`}>
          <div className="app-nav__links">
            {items.map((item) =>
              item.children ? (
                <NavGroup key={item.label} item={item} openKey={openKey} setOpenKey={setOpenKey} />
              ) : (
                <NavLink key={item.to} to={item.to} className={linkCls}>
                  {item.label}
                  <Badge n={badgeFor(item)} />
                </NavLink>
              )
            )}
          </div>

          <div className="app-nav__user">
            {user ? (
              <>
                {user.role === "patient" && <LangToggle className="lang-toggle--nav" />}
                <NavLink to="/profile" className={linkCls}>{tr("My Profile")}</NavLink>
                <button className="btn btn-light btn-sm" onClick={logout}>{tr("Logout")}</button>
              </>
            ) : (
              <Link className="btn btn-light btn-sm" to="/login">Login</Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;