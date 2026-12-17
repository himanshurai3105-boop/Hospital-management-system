import { useState, useEffect, useCallback } from "react";
import { toast } from "react-toastify";
import api from "../../services/api";
import Navbar from "../../components/Navbar";
import { TOPICS, TOPIC_LABEL } from "../../utils/queryTopics";

const STATUS = {
  new: { label: "New", color: "danger" },
  in_progress: { label: "In progress", color: "warning text-dark" },
  resolved: { label: "Resolved", color: "success" },
};
const TABS = [["new", "New"], ["in_progress", "In progress"], ["resolved", "Resolved"], ["all", "All"]];

const fmt = (d) =>
  d ? new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-";

const QueryCard = ({ item, onSaved }) => {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(item.status);
  const [reply, setReply] = useState(item.reply || "");
  const [saving, setSaving] = useState(false);
  const st = STATUS[item.status];

  const save = async () => {
    setSaving(true);
    try {
      await api.put(`/inquiries/${item._id}`, { status, reply });
      toast.success("Saved");
            window.dispatchEvent(new Event("queries-changed"));
      setOpen(false);
      onSaved();
    } catch (e) {
      toast.error(e.response?.data?.message || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card shadow-sm p-3 mb-3">
      <div className="d-flex justify-content-between flex-wrap gap-2">
        <div>
          <h6 className="mb-0">{item.subject}</h6>
          <small className="text-muted">
            {item.reference} · {item.source === "faq" ? "FAQ page" : "Contact page"} · {fmt(item.createdAt)}
          </small>
        </div>
        <span className="align-self-start">
          {item.topic && item.topic !== "other" && <span className="badge bg-light text-dark border me-1">{TOPIC_LABEL[item.topic]}</span>}
          <span className={`badge bg-${st.color}`}>{st.label}</span>
        </span>
      </div>

      <p className="mt-2 mb-2" style={{ whiteSpace: "pre-wrap" }}>{item.message}</p>
      <div className="small text-muted mb-2">
        👤 {item.name} · ✉️ <a href={`mailto:${item.email}`}>{item.email}</a> · 📞 <a href={`tel:${item.phone}`}>{item.phone}</a>
        {item.user && " · registered user"}
      </div>

      {item.reply && !open && (
        <div className="alert alert-light border small mb-2">
          <strong>Reply</strong> ({item.repliedBy?.name || "Front desk"}, {fmt(item.repliedAt)}):<br />
          <span style={{ whiteSpace: "pre-wrap" }}>{item.reply}</span>
          <div className="mt-1 text-muted">
            Sent by:{" "}
            {[item.replySent?.email && "email", item.replySent?.whatsapp && "WhatsApp", item.user && "their account (My queries)"].filter(Boolean).join(", ") ||
              "not sent automatically. Please call or email the patient."}
          </div>
        </div>
      )}

      {open ? (
        <div className="border-top pt-3">
          <label className="form-label small mb-1">Reply (registered users ise My Queries mein dekhte hain)</label>
          <textarea className="form-control mb-2" rows={4} maxLength={2000} value={reply} onChange={(e) => setReply(e.target.value)} />
          <div className="d-flex flex-wrap gap-2 align-items-center">
            <select className="form-select" style={{ maxWidth: "190px" }} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="new">New</option>
              <option value="in_progress">In progress</option>
              <option value="resolved">Resolved</option>
            </select>
            <button className="btn btn-success btn-sm" disabled={saving} onClick={save}>{saving ? "Saving..." : "Save"}</button>
            <button className="btn btn-link btn-sm" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <div>
          <button className="btn btn-sm btn-outline-primary" onClick={() => setOpen(true)}>
            {item.reply ? "Edit reply / status" : "Reply / update status"}
          </button>
        </div>
      )}
    </div>
  );
};

const QueriesInbox = () => {
  const [tab, setTab] = useState("new");
  const [topic, setTopic] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, pages: 1, counts: {} });

  useEffect(() => setPage(1), [tab, q, topic]);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/inquiries", { params: { status: tab === "all" ? undefined : tab, topic: topic || undefined, q: q.trim() || undefined, page } });
      setData(res.data);
    } catch (e) {
      toast.error(e.response?.data?.message || "Could not load queries");
    }
  }, [tab, topic, q, page]);

  useEffect(() => {
    const t = setTimeout(load, 350);
    const iv = setInterval(load, 30000);
    return () => {
      clearTimeout(t);
      clearInterval(iv);
    };
  }, [load]);

  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5">
        <h3 className="mb-1">Patient Queries</h3>
        <p className="text-muted small mb-3">
          Messages from the Contact and FAQ pages. The front desk and admin can both reply here. Your reply goes to the patient by
          email (and WhatsApp, if set up), and shows in their account if they were logged in.
        </p>

        <div className="card p-3 mb-3 shadow-sm">
          <div className="faq-cats mb-2">
            {TABS.map(([key, label]) => (
              <button key={key} type="button" className={`faq-cat${tab === key ? " is-active" : ""}`} onClick={() => setTab(key)}>
                {label} ({data.counts?.[key] ?? 0})
              </button>
            ))}
          </div>
          <div className="d-flex flex-wrap gap-2">
            <select className="form-select" style={{ maxWidth: 260 }} value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Topic">
              <option value="">All topics</option>
              {TOPICS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <input className="form-control flex-grow-1" style={{ minWidth: 220, width: "auto" }} placeholder="🔍 Name, email, phone, subject or reference" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>

        {data.items.length === 0 && <p className="text-muted">No queries here.</p>}
        {data.items.map((it) => (
          <QueryCard key={`${it._id}-${it.updatedAt}`} item={it} onSaved={load} />
        ))}

        {data.pages > 1 && (
          <div className="d-flex justify-content-between align-items-center">
            <button className="btn btn-sm btn-outline-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
            <small>Page {data.page} of {data.pages}</small>
            <button className="btn btn-sm btn-outline-secondary" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
          </div>
        )}
      </div>
    </>
  );
};

export default QueriesInbox;