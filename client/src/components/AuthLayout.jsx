import { Link } from "react-router-dom";
import { HOSPITAL } from "../config/hospitalInfo";
import { telHref } from "../utils/publicLinks";

// Login / Signup / Password pages ka dhaancha: bayen hospital ki photo, dayen form
const AuthLayout = ({ title, subtitle, children, footer }) => {
  const img = HOSPITAL.photos?.login;
  return (
    <div className="auth-shell">
      <aside className="auth-aside" style={img ? { "--auth-img": `url("${img}")` } : undefined}>
        <Link to="/" className="auth-aside__brand">
          <img src="/logo.svg" alt="" /> {HOSPITAL.name}
        </Link>

        <h2>Care that fits your day</h2>
        <p>Book visits, follow your turn live and keep every report in one safe place.</p>
        <ul className="auth-points">
          <li>Same-day tokens and specialist appointments</li>
          <li>Prescriptions and lab results online</li>
          <li>One account for the whole family</li>
        </ul>
        {HOSPITAL.phone && (
          <p className="auth-help">
            Need help? Call <a href={telHref(HOSPITAL.phone)}>{HOSPITAL.phone}</a>
          </p>
        )}
      </aside>

      <main className="auth-main">
        <Link to="/" className="auth-mobile-brand">
          <img src="/logo.svg" alt="" /> {HOSPITAL.name}
        </Link>
        <div className="auth-card">
          <h3 className="mb-1">{title}</h3>
          {subtitle && <p className="text-muted mb-4">{subtitle}</p>}
          {children}
          <p className="text-center mt-4 mb-0">{footer}</p>
        </div>
        <Link to="/" className="auth-back mt-3">← Back to the website</Link>
      </main>
    </div>
  );
};

export default AuthLayout;
