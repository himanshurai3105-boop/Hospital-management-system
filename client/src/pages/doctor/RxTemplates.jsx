import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import Navbar from "../../components/Navbar";
import { labCategoryLabels } from "../../utils/labCategories";

const EMPTY = { name: "", diagnosis: "", prescription: "", notes: "", followUpDays: "", medicines: [], labTests: [] };

// Server ke template ko editor ke roop mein badlo
const toForm = (t) => ({
  _id: t._id,
  name: t.name || "",
  diagnosis: t.diagnosis || "",
  prescription: t.prescription || "",
  notes: t.notes || "",
  followUpDays: t.followUpDays ?? "",
  medicines: (t.medicines || [])
    .filter((m) => m.medicine?._id)
    .map((m) => ({ medicine: m.medicine._id, name: m.medicine.name, quantity: m.quantity || 1 })),
  labTests: (t.labTests || [])
    .filter((l) => l.test?._id)
    .map((l) => ({
      test: l.test._id,
      name: l.test.name,
      category: l.test.category,
      inactive: l.test.isActive === false,
      priority: l.priority || "routine",
      instructions: l.instructions || "",
    })),
});

const RxTemplates = () => {
  const [enabled, setEnabled] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState(false);
  const [form, setForm] = useState(null); // null = editor band
  const [saving, setSaving] = useState(false);
  const [catalog, setCatalog] = useState([]);
  const [medSearch, setMedSearch] = useState("");
  const [medResults, setMedResults] = useState([]);
  const formRef = useRef(null);
  const formKey = form ? form._id || "new" : null;

  // Editor khulte hi uss tak scroll (neeche ke card se "Edit" dabane par bhi dikhe)
  useEffect(() => {
    if (formKey) formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [formKey]);

  const load = async () => {
    try {
      const { data } = await api.get("/rx-templates");
      setEnabled(data.enabled);
      setTemplates(data.templates);
    } catch (e) {
      toast.error(e.response?.data?.message || "Could not load templates");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    api.get("/lab/tests").then((r) => setCatalog(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const q = medSearch.trim();
    if (!q) {
      setMedResults([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await api.get("/reports/doctor/medicines", { params: { q } });
        setMedResults(res.data);
      } catch {
        setMedResults([]);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [medSearch]);

  const grouped = useMemo(() => {
    const g = {};
    for (const t of catalog) (g[t.category] = g[t.category] || []).push(t);
    return g;
  }, [catalog]);

  const toggle = async () => {
    setSwitching(true);
    try {
      const { data } = await api.patch("/rx-templates/settings", { enabled: !enabled });
      setEnabled(data.enabled);
      toast.success(data.enabled ? "Templates will show on the report form" : "Templates are hidden from the report form");
    } catch (e) {
      toast.error(e.response?.data?.message || "Could not change the setting");
    } finally {
      setSwitching(false);
    }
  };

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const addMed = (m) => {
    if (form.medicines.some((x) => x.medicine === m._id)) return toast.info("This medicine is already added");
    set({ medicines: [...form.medicines, { medicine: m._id, name: m.name, quantity: 1 }] });
    setMedSearch("");
    setMedResults([]);
  };

  const addTest = (id) => {
    const t = catalog.find((x) => x._id === id);
    if (!t) return;
    if (form.labTests.some((x) => x.test === id)) return toast.info("This test is already added");
    set({ labTests: [...form.labTests, { test: id, name: t.name, category: t.category, priority: "routine", instructions: "" }] });
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error("Template name is required");
    const payload = {
      ...form,
      followUpDays: form.followUpDays === "" ? undefined : Number(form.followUpDays),
      medicines: form.medicines.map((m) => ({ medicine: m.medicine, quantity: Number(m.quantity) || 1 })),
      labTests: form.labTests.map((l) => ({ test: l.test, priority: l.priority, instructions: l.instructions })),
    };
    setSaving(true);
    try {
      if (form._id) await api.put(`/rx-templates/${form._id}`, payload);
      else await api.post("/rx-templates", payload);
      toast.success(form._id ? "Template updated" : "Template created");
      setForm(null);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save the template");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (t) => {
    if (!window.confirm(`Delete the template "${t.name}"? Reports made with it are not affected.`)) return;
    try {
      await api.delete(`/rx-templates/${t._id}`);
      toast.success("Template deleted");
      if (form?._id === t._id) setForm(null);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not delete the template");
    }
  };

  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5" style={{ maxWidth: "920px" }}>
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
          <div>
            <h3 className="mb-1">Prescription templates</h3>
            <p className="text-muted mb-0">Save prescriptions you write often and fill them in one click.</p>
          </div>
          <Link to="/doctor/add-report" className="btn btn-outline-secondary">
            Go to Add Report
          </Link>
        </div>

        <div className={`rx-bar card shadow-sm mb-4 ${enabled ? "rx-bar--on" : ""}`}>
          <div className="d-flex align-items-center gap-3 flex-wrap">
            <span className="rx-bar__icon" aria-hidden="true">⚡</span>
            <div className="flex-grow-1">
              <div className="fw-semibold">Use templates on the report form</div>
              <div className="small text-muted">
                {enabled
                  ? "On. Your templates show at the top of Add Report and Edit Report."
                  : "Off. The report form looks the same as before. Your saved templates stay here."}
              </div>
            </div>
            <div className="form-check form-switch m-0">
              <input
                className="form-check-input rx-bar__switch"
                type="checkbox"
                role="switch"
                id="rx-switch-page"
                checked={enabled}
                disabled={switching || loading}
                onChange={toggle}
              />
              <label className="form-check-label small" htmlFor="rx-switch-page">
                {enabled ? "On" : "Off"}
              </label>
            </div>
          </div>
        </div>

        {form ? (
          <form ref={formRef} className="card shadow-sm p-4 mb-4" onSubmit={save} style={{ scrollMarginTop: "80px" }}>
            <h5 className="mb-3">{form._id ? "Edit template" : "New template"}</h5>
            <div className="row g-3">
              <div className="col-md-7">
                <label className="form-label">Template name</label>
                <input className="form-control" maxLength={60} value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Viral fever" required />
              </div>
              <div className="col-md-5">
                <label className="form-label">Follow-up after (days, optional)</label>
                <input
                  type="number"
                  min="0"
                  max="365"
                  className="form-control"
                  value={form.followUpDays}
                  onChange={(e) => set({ followUpDays: e.target.value })}
                />
              </div>
              <div className="col-12">
                <label className="form-label">Diagnosis</label>
                <input className="form-control" value={form.diagnosis} onChange={(e) => set({ diagnosis: e.target.value })} />
              </div>
              <div className="col-12">
                <label className="form-label">Prescription / advice</label>
                <textarea className="form-control" rows={3} value={form.prescription} onChange={(e) => set({ prescription: e.target.value })} />
              </div>
              <div className="col-12">
                <label className="form-label">Notes (optional)</label>
                <textarea className="form-control" rows={2} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
              </div>
            </div>

            <h6 className="mt-4">Medicines</h6>
            <div className="position-relative mb-2">
              <input className="form-control" placeholder="🔍 Search medicine to add" value={medSearch} onChange={(e) => setMedSearch(e.target.value)} />
              {medResults.length > 0 && (
                <div className="list-group position-absolute w-100 shadow" style={{ zIndex: 10, maxHeight: "240px", overflowY: "auto" }}>
                  {medResults.map((m) => (
                    <button type="button" key={m._id} className="list-group-item list-group-item-action d-flex justify-content-between" onClick={() => addMed(m)}>
                      <span>{m.name}</span>
                      <small className="text-muted">₹{m.price}</small>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {form.medicines.length === 0 && <p className="small text-muted">No medicines.</p>}
            {form.medicines.map((m, i) => (
              <div key={m.medicine} className="d-flex align-items-center gap-2 mb-2">
                <div className="flex-grow-1">{m.name}</div>
                <input
                  type="number"
                  min="1"
                  max="100"
                  className="form-control"
                  style={{ width: "90px" }}
                  value={m.quantity}
                  onChange={(e) => set({ medicines: form.medicines.map((x, j) => (j === i ? { ...x, quantity: e.target.value } : x)) })}
                />
                <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => set({ medicines: form.medicines.filter((_, j) => j !== i) })}>
                  ✕
                </button>
              </div>
            ))}

            <h6 className="mt-4">Lab tests</h6>
            <select className="form-select mb-2" value="" onChange={(e) => addTest(e.target.value)}>
              <option value="">+ Add a lab test</option>
              {Object.entries(grouped).map(([cat, list]) => (
                <optgroup key={cat} label={labCategoryLabels[cat] || cat}>
                  {list.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {form.labTests.length === 0 && <p className="small text-muted">No lab tests.</p>}
            {form.labTests.map((l, i) => (
              <div key={l.test} className="d-flex align-items-center gap-2 mb-2">
                <div className="flex-grow-1">
                  {l.name} {l.inactive && <span className="badge bg-secondary">No longer offered</span>}
                </div>
                <select
                  className="form-select form-select-sm"
                  style={{ width: "120px" }}
                  value={l.priority}
                  onChange={(e) => set({ labTests: form.labTests.map((x, j) => (j === i ? { ...x, priority: e.target.value } : x)) })}
                >
                  <option value="routine">Routine</option>
                  <option value="urgent">Urgent</option>
                </select>
                <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => set({ labTests: form.labTests.filter((_, j) => j !== i) })}>
                  ✕
                </button>
              </div>
            ))}

            <div className="d-flex gap-2 mt-4">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving..." : form._id ? "Save changes" : "Create template"}
              </button>
              <button type="button" className="btn btn-link" onClick={() => setForm(null)}>
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <button className="btn btn-primary mb-4" onClick={() => setForm({ ...EMPTY })}>
            + New template
          </button>
        )}

        {loading ? (
          <p>Loading...</p>
        ) : templates.length === 0 ? (
          <div className="card p-4 text-center text-muted">
            No templates yet. Create one here, or fill a report and press <strong>Save as template</strong>.
          </div>
        ) : (
          <div className="row g-3">
            {templates.map((t) => (
              <div className="col-md-6" key={t._id}>
                <div className="card shadow-sm h-100 p-3">
                  <div className="d-flex justify-content-between gap-2">
                    <h6 className="mb-1">{t.name}</h6>
                    <small className="text-muted text-nowrap">Used {t.usedCount || 0}×</small>
                  </div>
                  {t.diagnosis && <div className="small mb-1">{t.diagnosis}</div>}
                  <div className="small text-muted mb-3">
                    {t.medicines.length} medicine{t.medicines.length === 1 ? "" : "s"} · {t.labTests.length} test
                    {t.labTests.length === 1 ? "" : "s"}
                    {t.followUpDays != null && ` · follow-up in ${t.followUpDays} day${t.followUpDays === 1 ? "" : "s"}`}
                  </div>
                  <div className="mt-auto d-flex gap-2">
                    <button className="btn btn-sm btn-outline-primary" onClick={() => setForm(toForm(t))}>
                      Edit
                    </button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => remove(t)}>
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default RxTemplates;
