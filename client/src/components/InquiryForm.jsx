import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useLang } from "../i18n/LangContext";
import { TOPICS } from "../utils/queryTopics";

const empty = { name: "", email: "", phone: "", topic: "", subject: "", message: "", website: "" };

const InquiryForm = ({ source = "contact", title = "Ask us a question", subtitle = "All fields are required. We reply by phone or email." }) => {
  const { user } = useAuth();
  const { t } = useLang();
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
    if (f.name.trim().length < 2) return toast.error(t("Please enter your full name"));
    if (!f.topic) return toast.error(t("Please choose what your message is about"));
    if (!/^[6-9]\d{9}$/.test(f.phone)) return toast.error(t("Please enter a valid 10-digit phone number"));
    if (f.subject.trim().length < 3) return toast.error(t("Please add a subject"));
    if (f.message.trim().length < 10) return toast.error(t("Please write at least 10 characters in your message"));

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
      <div className="pub-form pub-form--done">
        <span className="pub-form__done-icon" aria-hidden="true">✓</span>
        <h3>{t("Message sent")}</h3>
        <p>{t("Thank you. Our front desk team will reply by email, usually within one working day.")}</p>
        {doneRef !== "-" && <p className="pub-form__ref">{t("Reference number:")} <strong>{doneRef}</strong></p>}
        {user && <p className="small">{t("You can see our reply under Help, My queries.")}</p>}
        <button type="button" className="pub-btn pub-btn--ghost" onClick={() => setDoneRef(null)}>{t("Send another message")}</button>
      </div>
    );
  }

  return (
    <div className="pub-form">
      <h3>{t(title)}</h3>
      {subtitle && <p className="pub-form__sub">{t(subtitle)}</p>}

      <form onSubmit={submit} noValidate>
        {/* Honeypot: insaan ko dikhta nahi, bot bhar deta hai */}
        <input className="hp" name="website" tabIndex={-1} autoComplete="off" value={f.website} onChange={change} aria-hidden="true" />

        <div className="row g-3">
          <div className="col-12">
            <label className="form-label" htmlFor={`${source}-name`}>{t("Full name")}</label>
            <input id={`${source}-name`} name="name" className="form-control" autoComplete="name" maxLength={100} value={f.name} onChange={change} required />
          </div>
          <div className="col-md-6">
            <label className="form-label" htmlFor={`${source}-email`}>{t("Email")}</label>
            <input id={`${source}-email`} type="email" name="email" className="form-control" placeholder="you@example.com" autoComplete="email" maxLength={120} value={f.email} onChange={change} required />
          </div>
          <div className="col-md-6">
            <label className="form-label" htmlFor={`${source}-phone`}>{t("Mobile number")}</label>
            <input id={`${source}-phone`} type="tel" name="phone" className="form-control" inputMode="numeric" placeholder={t("10 digits")} autoComplete="tel-national" value={f.phone} onChange={change} required />
          </div>
          <div className="col-12">
            <label className="form-label" htmlFor={`${source}-topic`}>{t("What is it about?")}</label>
            <select id={`${source}-topic`} name="topic" className="form-select" value={f.topic} onChange={change} required>
              <option value="" disabled>{t("Choose one")}</option>
              {TOPICS.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}
            </select>
          </div>
          <div className="col-12">
            <label className="form-label" htmlFor={`${source}-subject`}>{t("Subject")}</label>
            <input id={`${source}-subject`} name="subject" className="form-control" placeholder={t("For example: question about my bill")} maxLength={150} value={f.subject} onChange={change} required />
          </div>
          <div className="col-12">
            <label className="form-label" htmlFor={`${source}-message`}>{t("Message")}</label>
            <textarea id={`${source}-message`} name="message" className="form-control" rows={5} maxLength={2000} value={f.message} onChange={change} required />
            <div className="form-text text-end">{f.message.length}/2000</div>
          </div>
        </div>

        <p className="pub-form__note">
          This form is not for emergencies. In a medical emergency call <strong>112</strong> or go to the nearest emergency desk.
        </p>
        <button type="submit" className="pub-btn pub-btn--primary w-100 justify-content-center" disabled={sending}>
          {sending ? t("Sending…") : t("Send message")}
        </button>
      </form>
    </div>
  );
};

export default InquiryForm;
