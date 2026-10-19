import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../services/api";
import AuthLayout from "../components/AuthLayout";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await api.post("/auth/forgot-password", { email: email.trim() });
      setSent(true);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not send the email");
    } finally {
      setSending(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot password?"
      subtitle="Enter your registered email and we will send you a reset link."
      footer={<Link to="/login">← Back to login</Link>}
    >
      {sent ? (
        <div className="alert alert-success">
          If this email is registered, a reset link is on its way. It works for 30 minutes. Please check your spam folder too.
        </div>
      ) : (
        <form onSubmit={submit}>
          <div className="mb-4">
            <label className="form-label">Email</label>
            <input type="email" className="form-control" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <button className="btn btn-primary w-100 py-2" disabled={sending}>
            {sending ? "Sending..." : "Send reset link"}
          </button>
        </form>
      )}
    </AuthLayout>
  );
};

export default ForgotPassword;