import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../services/api";
import AuthLayout from "../components/AuthLayout";

const RULES = [
  ["At least 8 characters", (p) => p.length >= 8],
  ["One uppercase letter", (p) => /[A-Z]/.test(p)],
  ["One lowercase letter", (p) => /[a-z]/.test(p)],
  ["One number", (p) => /[0-9]/.test(p)],
  ["One special character", (p) => /[^A-Za-z0-9]/.test(p)],
];

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);

  const results = RULES.map(([label, test]) => [label, test(pw)]);
  const passed = results.filter(([, ok]) => ok).length;

  const submit = async (e) => {
    e.preventDefault();
    if (passed < RULES.length || pw.length > 72) return toast.error("Password does not meet all requirements");
    setSaving(true);
    try {
      const res = await api.post(`/auth/reset-password/${token}`, { password: pw });
      toast.success(res.data.message);
      navigate("/login");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not reset the password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a strong password you have not used before."
      footer={<Link to="/forgot-password">Link expired? Get a new one</Link>}
    >
      <form onSubmit={submit}>
        <div className="mb-3">
          <label className="form-label">New password</label>
          <div className="pw-wrap">
            <input type={show ? "text" : "password"} className="form-control" autoComplete="new-password" maxLength={72} value={pw} onChange={(e) => setPw(e.target.value)} required />
            <button type="button" className="pw-toggle" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
          </div>
          {pw && (
            <div className="mt-2 small">
              {results.map(([label, ok]) => (
                <div key={label} className={ok ? "text-success" : "text-danger"}>{ok ? "✓" : "✗"} {label}</div>
              ))}
            </div>
          )}
        </div>
        <button className="btn btn-primary w-100 py-2" disabled={saving}>{saving ? "Saving..." : "Reset password"}</button>
      </form>
    </AuthLayout>
  );
};

export default ResetPassword;