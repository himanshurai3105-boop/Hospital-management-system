import { Link } from "react-router-dom";
import { HOSPITAL } from "../config/hospitalInfo";

const SiteFooter = () => (
  <footer className="bg-dark text-white text-center py-4">
    <p className="mb-2 fw-semibold">🏥 {HOSPITAL.name}</p>
    <div className="d-flex justify-content-center gap-3 flex-wrap mb-2 small">
      <Link className="text-white-50" to="/">Home</Link>
      <Link className="text-white-50" to="/faq">FAQ</Link>
      <Link className="text-white-50" to="/contact">Contact Us</Link>
      <Link className="text-white-50" to="/login">Login</Link>
    </div>
    <p className="mb-0 text-white-50 small">
      © {new Date().getFullYear()} {HOSPITAL.name} Management System. All rights reserved.
    </p>
  </footer>
);

export default SiteFooter;