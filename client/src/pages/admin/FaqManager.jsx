import { useState, useEffect, useCallback, useMemo } from "react";
import { toast } from "react-toastify";
import api from "../../services/api";
import Navbar from "../../components/Navbar";
import { FAQS as DEFAULTS } from "../../data/faqs";

const empty = { category: "", question: "", answer: "", isActive: true };

const FaqManager = () => {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [cat, setCat] = useState("all");
  const [term, setTerm] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await api.get("/faqs/admin");
      setItems(res.data);
    } catch (e) {
      toast.error(e.response?.data?.message || "Could not load FAQs");
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const categories = useMemo(() => [...new Set(items.map((i) => i.category))], [items]);

  // Category ka last FAQ delete ho gaya to filter reset
  useEffect(() => {
    if (cat !== "all" && !categories.includes(cat)) setCat("all");
  }, [categories, cat]);

  const t = term.trim().toLowerCase();
  const shown = items.filter(
    (i) =>
      (cat === "all" || i.category === cat) &&
      (!t || i.question.toLowerCase().includes(t) || i.answer.toLowerCase().includes(t))
  );

  const openNew = () => {
    setForm({ ...empty, category: cat !== "all" ? cat : "" });
    setEditingId(null);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openEdit = (i) => {
    setForm({ category: i.category, question: i.question, answer: i.answer, isActive: i.isActive });
    setEditingId(i._id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(empty);
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) await api.put(`/faqs/${editingId}`, form);
      else await api.post("/faqs", form);
      toast.success(editingId ? "FAQ updated" : "FAQ added");
      closeForm();
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save FAQ");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (i) => {
    try {
      await api.put(`/faqs/${i._id}`, { isActive: !i.isActive });
      load();
    } catch (error) {
      toast.error("Could not update");
    }
  };

  const remove = async (i) => {
    if (!window.confirm("Delete this FAQ permanently?")) return;
    try {
      await api.delete(`/faqs/${i._id}`);
      toast.success("FAQ deleted");
      load();
    } catch (error) {
      toast.error("Could not delete");
    }
  };

  const move = async (i, dir) => {
    try {
      await api.put(`/faqs/${i._id}/move`, { dir });
      load();
    } catch (error) {
      toast.error("Could not move");
    }
  };

  const importDefaults = async () => {
    try {
      const res = await api.post("/faqs/import", {
        items: DEFAULTS.map((f) => ({ category: f.cat, question: f.q, answer: f.a })),
      });
      toast.success(res.data.message);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not import");
    }
  };

  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
          <h3 className="mb-0">FAQ Manager</h3>
          <button className="btn btn-primary" onClick={showForm ? closeForm : openNew}>
            {showForm ? "Cancel" : "+ Add FAQ"}
          </button>
        </div>

        {showForm && (
          <form onSubmit={submit} className="card shadow-sm p-4 mb-4">
            <h5>{editingId ? "Edit FAQ" : "Add FAQ"}</h5>
            <div className="mb-3">
              <label className="form-label">Category</label>
              <input
                className="form-control" list="faq-cats" maxLength={40} required
                placeholder="e.g. Appointments"
                value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
              <datalist id="faq-cats">
                {categories.map((c) => <option key={c} value={c} />)}
              </datalist>
            </div>
            <div className="mb-3">
              <label className="form-label">Question</label>
              <input
                className="form-control" maxLength={200} required
                value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })}
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Answer</label>
              <textarea
                className="form-control" rows={5} maxLength={2000} required
                value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })}
              />
              <div className="form-text text-end">{form.answer.length}/2000. Nayi line ke liye Enter dabao.</div>
            </div>
            <div className="form-check mb-3">
              <input
                id="faq-active" type="checkbox" className="form-check-input"
                checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              <label htmlFor="faq-active" className="form-check-label">Show on the website</label>
            </div>
            <div>
              <button className="btn btn-success" disabled={saving}>{saving ? "Saving..." : editingId ? "Update FAQ" : "Save FAQ"}</button>
            </div>
          </form>
        )}

        {loaded && items.length === 0 && (
          <div className="alert alert-info">
            <strong>Abhi database mein koi FAQ nahi hai</strong>, isliye website code wale default FAQ dikha rahi hai.
            Unhe yahan se edit karne ke liye pehle import karo.
            <div className="mt-2">
              <button className="btn btn-primary btn-sm" onClick={importDefaults}>Import current {DEFAULTS.length} FAQs</button>
            </div>
          </div>
        )}

        {items.length > 0 && (
          <>
            <div className="card p-3 mb-3 shadow-sm">
              <div className="row g-2">
                <div className="col-md-8">
                  <input className="form-control" placeholder="🔍 Search question or answer" value={term} onChange={(e) => setTerm(e.target.value)} />
                </div>
                <div className="col-md-4">
                  <select className="form-select" value={cat} onChange={(e) => setCat(e.target.value)}>
                    <option value="all">All categories ({items.length})</option>
                    {categories.map((c) => (
                      <option key={c} value={c}>{c} ({items.filter((i) => i.category === c).length})</option>
                    ))}
                  </select>
                </div>
              </div>
              <small className="text-muted mt-2">
                {shown.length} FAQ(s) · ↑ ↓ se usi category ke andar order badlo · Hidden FAQ website par nahi dikhte
              </small>
            </div>

            {shown.length === 0 && <p className="text-muted">No FAQ matches.</p>}
            {shown.map((i) => (
              <div key={i._id} className={`card shadow-sm p-3 mb-2 ${!i.isActive ? "faq-hidden" : ""}`}>
                <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
                  <div className="flex-grow-1" style={{ minWidth: "220px" }}>
                    <span className="badge bg-primary me-2">{i.category}</span>
                    {!i.isActive && <span className="badge bg-secondary">Hidden</span>}
                    <h6 className="mt-2 mb-1">{i.question}</h6>
                    <p className="mb-0 text-muted small faq-clamp">{i.answer}</p>
                  </div>
                  <div className="d-flex flex-wrap gap-1">
                    <button className="btn btn-sm btn-outline-secondary" title="Move up" onClick={() => move(i, "up")}>↑</button>
                    <button className="btn btn-sm btn-outline-secondary" title="Move down" onClick={() => move(i, "down")}>↓</button>
                    <button className="btn btn-sm btn-outline-primary" onClick={() => openEdit(i)}>Edit</button>
                    <button className={`btn btn-sm btn-outline-${i.isActive ? "warning" : "success"}`} onClick={() => toggle(i)}>
                      {i.isActive ? "Hide" : "Show"}
                    </button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => remove(i)}>Delete</button>
                  </div>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </>
  );
};

export default FaqManager;