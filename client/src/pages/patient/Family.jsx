import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import Navbar from "../../components/Navbar";
import { useAuth } from "../../context/AuthContext";
import { useLang } from "../../i18n/LangContext";
import { relationLabel } from "../../utils/patientLabel";

const RELATIONS = ["spouse", "father", "mother", "son", "daughter", "brother", "sister", "grandparent", "other"];
const GENDERS = [
  ["male", "Male"],
  ["female", "Female"],
  ["other", "Other"],
];
const MAX = 8;
const EMPTY = { name: "", relation: "", age: "", gender: "", phone: "" };

const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const FamilyPage = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const [members, setMembers] = useState(null);
  const [form, setForm] = useState(null); // null = form band; {_id?} = edit
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get("/family");
      setMembers(data);
    } catch (e) {
      toast.error(e.response?.data?.message || t("Could not load family members"));
      setMembers([]);
    }
  };

  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error(t("Please enter the name"));
    if (!form.relation) return toast.error(t("Please choose a relation"));
    if (form.phone && !/^[6-9]\d{9}$/.test(form.phone)) return toast.error(t("Please enter a valid 10-digit phone number"));
    const payload = {
      name: form.name.trim(),
      relation: form.relation,
      age: form.age === "" ? undefined : Number(form.age),
      gender: form.gender || undefined,
      phone: form.phone || undefined,
    };
    setSaving(true);
    try {
      if (form._id) await api.put(`/family/${form._id}`, payload);
      else await api.post("/family", payload);
      toast.success(form._id ? t("Details updated") : t("{name} added to your family", { name: payload.name }));
      setForm(null);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || t("Could not save"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (m) => {
    if (!window.confirm(t("Remove {name}? Their past visits and reports stay in your health timeline.", { name: m.name }))) return;
    try {
      await api.delete(`/family/${m._id}`);
      toast.success(t("{name} removed", { name: m.name }));
      if (form?._id === m._id) setForm(null);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || t("Could not remove"));
    }
  };

  const edit = (m) =>
    setForm({ _id: m._id, name: m.name, relation: m.relation, age: m.age ?? "", gender: m.gender || "", phone: m.phone || "" });

  const full = members && members.length >= MAX;

  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5" style={{ maxWidth: "980px" }}>
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-4">
          <div>
            <h3 className="mb-1">{t("My Family")}</h3>
            <p className="text-muted mb-0">
              {t("Book visits for your parents, children and others from this one account. Each person keeps their own visits, prescriptions and lab results.")}
            </p>
          </div>
          {!form && (
            <button className="btn btn-primary" disabled={!members || full} onClick={() => setForm({ ...EMPTY })}>
              + {t("Add family member")}
            </button>
          )}
        </div>

        {full && !form && <div className="alert alert-info">{t("You can add up to {n} family members.", { n: MAX })}</div>}

        {form && (
          <form className="card shadow-sm p-4 mb-4" onSubmit={save}>
            <h5 className="mb-3">{form._id ? t("Edit details") : t("Add family member")}</h5>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label" htmlFor="fm-name">{t("Full name")}</label>
                <input id="fm-name" className="form-control" maxLength={60} value={form.name} onChange={(e) => set({ name: e.target.value })} autoFocus required />
              </div>
              <div className="col-md-6">
                <label className="form-label" htmlFor="fm-rel">{t("Relation to you")}</label>
                <select id="fm-rel" className="form-select" value={form.relation} onChange={(e) => set({ relation: e.target.value })} required>
                  <option value="">{t("Choose")}</option>
                  {RELATIONS.map((r) => (
                    <option key={r} value={r}>
                      {t(relationLabel(r))}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label" htmlFor="fm-age">{t("Age")}</label>
                <input id="fm-age" type="number" min="0" max="120" className="form-control" value={form.age} onChange={(e) => set({ age: e.target.value })} />
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label" htmlFor="fm-gender">{t("Gender")}</label>
                <select id="fm-gender" className="form-select" value={form.gender} onChange={(e) => set({ gender: e.target.value })}>
                  <option value="">{t("Choose")}</option>
                  {GENDERS.map(([v, l]) => (
                    <option key={v} value={v}>
                      {t(l)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label" htmlFor="fm-phone">
                  {t("Mobile number")} <span className="text-muted small">({t("optional")})</span>
                </label>
                <input
                  id="fm-phone"
                  type="tel"
                  inputMode="numeric"
                  className="form-control"
                  placeholder={t("10 digits")}
                  value={form.phone}
                  onChange={(e) => set({ phone: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                />
              </div>
            </div>
            <p className="small text-muted mt-3 mb-0">{t("Age and gender go on prescriptions and lab reports, so please fill them correctly.")}</p>
            <div className="d-flex gap-2 mt-3">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? t("Saving…") : form._id ? t("Save changes") : t("Add member")}
              </button>
              <button type="button" className="btn btn-link" onClick={() => setForm(null)}>
                {t("Cancel")}
              </button>
            </div>
          </form>
        )}

        <div className="row g-3">
          {/* Account wala khud */}
          <div className="col-md-6">
            <div className="family-card family-card--me h-100">
              <span className="family-card__avatar">{initials(user?.name)}</span>
              <div className="family-card__body">
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <h6 className="mb-0">{user?.name}</h6>
                  <span className="family-card__rel">{t("You")}</span>
                </div>
                <div className="small text-muted">
                  {[user?.age != null ? t("{n} yrs", { n: user.age }) : "", user?.gender ? t(user.gender[0].toUpperCase() + user.gender.slice(1)) : "", user?.hospitalId]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
                <div className="family-card__actions">
                  <Link to="/patient/book-appointment?type=daily" className="btn btn-sm btn-primary">{t("Book a visit")}</Link>
                  <Link to="/patient/health-records?member=self" className="btn btn-sm btn-outline-secondary">{t("Health timeline")}</Link>
                </div>
              </div>
            </div>
          </div>

          {members === null
            ? [1, 2].map((i) => (
                <div className="col-md-6" key={i}>
                  <div className="family-card h-100 placeholder-glow">
                    <span className="placeholder col-8" />
                  </div>
                </div>
              ))
            : members.map((m) => (
                <div className="col-md-6" key={m._id}>
                  <div className="family-card h-100">
                    <span className="family-card__avatar family-card__avatar--member">{initials(m.name)}</span>
                    <div className="family-card__body">
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <h6 className="mb-0">{m.name}</h6>
                        <span className="family-card__rel">{t(relationLabel(m.relation))}</span>
                      </div>
                      <div className="small text-muted">
                        {[m.age != null ? t("{n} yrs", { n: m.age }) : "", m.gender ? t(m.gender[0].toUpperCase() + m.gender.slice(1)) : "", m.phone]
                          .filter(Boolean)
                          .join(" · ") || t("Add age and gender for correct reports")}
                      </div>
                      <div className="family-card__actions">
                        <Link to={`/patient/book-appointment?type=daily&member=${m._id}`} className="btn btn-sm btn-primary">
                          {t("Book a visit")}
                        </Link>
                        <Link to={`/patient/health-records?member=${m._id}`} className="btn btn-sm btn-outline-secondary">
                          {t("Health timeline")}
                        </Link>
                        <button className="btn btn-sm btn-link" onClick={() => edit(m)}>
                          {t("Edit")}
                        </button>
                        <button className="btn btn-sm btn-link text-danger" onClick={() => remove(m)}>
                          {t("Remove")}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
        </div>

        {members?.length === 0 && !form && (
          <div className="family-empty mt-4">
            <span aria-hidden="true">👨‍👩‍👧</span>
            <div>
              <strong>{t("No family members yet")}</strong>
              <p className="mb-0 small text-muted">
                {t("Add your parents, spouse or children to book their visits and keep their reports with yours.")}
              </p>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default FamilyPage;
