import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const empty = { name: "", email: "", phone: "", subject: "", message: "", website: "" };

const InquiryForm = ({ source = "contact", title = "Have Any Question?", subtitle = "Fill the form below and we will get back to you as soon as possible." }) => {
  const { user } = useAuth();
  const [f, setF] = useState(empty);
  const [sending, setSending] = useState(false);
  const [doneRef, setDoneRef] = useState(null);

  // Logged-in user ho to naam, email, phone pehle se bhar do
  useEffect(() => {
    if (!user) return;
    setF((p) => ({
      ...p,
      name: p.name || user.name || "",
      email: p.email || user.email || "",
      phone: p.phone || user.phone || "",
    }));
  }, [user]);

  const change = (e) => {
    const { name, value } = e.target;
    setF({ ...f, [name]: name === "phone" ? value.replace(/\D/g, "").slice(0, 10) : value });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (f.name.trim().length < 2) return toast.error("Please enter your full name");
    if (!/^[6-9]\d{9}$/.test(f.phone)) return toast.error("Please enter a valid 10-digit phone number");
    if (f.subject.trim().length < 3) return toast.error("Please add a subject");
    if (f.message.trim().length < 10) return toast.error("Please write at least 10 characters in your message");

    setSending(true);
    try {
      const res = await api.post("/inquiries", { ...f, source });
      setDoneRef(res.data.reference);
      setF({ ...empty, name: user?.name || "", email: user?.email || "", phone: user?.phone || "" });
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not send your message");
    } finally {
      setSending(false);
    }
  };

  if (doneRef) {
    return (
      <div className="card shadow-sm p-4 text-center">
        <div style={{ fontSize: "3rem" }} className="floating-3d-icon">✅</div>
        <h4 className="mt-2">Message sent</h4>
        <p className="text-muted mb-1">Thank you. Our team will contact you soon.</p>
        {doneRef !== "-" && <p className="mb-3">Your reference: <strong>{doneRef}</strong></p>}
        {user && <p className="small text-muted">You can see our reply under Help → My Queries.</p>}
        <button className="btn btn-primary" onClick={() => setDoneRef(null)}>Send another message</button>
      </div>
    );
  }

  return (
    <div className="card shadow-sm p-4">
      <h4 className="text-center mb-1">{title}</h4>
      <p className="text-center text-muted mb-4">{subtitle}</p>

      <div className="alert alert-warning small py-2">
        This form is not for emergencies. In a medical emergency call <strong>112</strong> or go to the nearest emergency desk.
      </div>

      <form onSubmit={submit} noValidate>
        {/* Honeypot: insaan ko dikhta nahi, bot bhar deta hai */}
        <input className="hp" name="website" tabIndex={-1} autoComplete="off" value={f.website} onChange={change} aria-hidden="true" />

        <div className="mb-3">
          <label className="form-label">Name*</label>
          <input name="name" className="form-control" placeholder="Full name" autoComplete="name" maxLength={100} value={f.name} onChange={change} required />
        </div>
        <div className="row g-3 mb-3">
          <div className="col-md-6">
            <label className="form-label">Email*</label>
            <input type="email" name="email" className="form-control" placeholder="Email address" autoComplete="email" maxLength={120} value={f.email} onChange={change} required />
          </div>
          <div className="col-md-6">
            <label className="form-label">Phone*</label>
            <input type="tel" name="phone" className="form-control" inputMode="numeric" placeholder="10-digit mobile number" autoComplete="tel-national" value={f.phone} onChange={change} required />
          </div>
        </div>
        <div className="mb-3">
          <label className="form-label">Subject*</label>
          <input name="subject" className="form-control" placeholder="Subject" maxLength={150} value={f.subject} onChange={change} required />
        </div>
        <div className="mb-3">
          <label className="form-label">Message*</label>
          <textarea name="message" className="form-control" rows={5} placeholder="Message…" maxLength={2000} value={f.message} onChange={change} required />
          <div className="form-text text-end">{f.message.length}/2000</div>
        </div>
        <button type="submit" className="btn btn-primary w-100 py-2" disabled={sending}>
          {sending ? "Sending..." : "Submit"}
        </button>
      </form>
    </div>
  );
};

export default InquiryForm;