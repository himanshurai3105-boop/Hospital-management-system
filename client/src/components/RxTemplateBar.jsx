import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../services/api";

// Report form ke upar: doctor ka on/off switch aur uske templates.
// Switch off ho to sirf ek chhoti line dikhti hai, form pehle jaisa hi rehta hai.
const RxTemplateBar = ({ onApply, onEnabledChange, refreshKey }) => {
  const [enabled, setEnabled] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .get("/rx-templates")
      .then(({ data }) => {
        if (!alive) return;
        setEnabled(data.enabled);
        setTemplates(data.templates);
        onEnabledChange?.(data.enabled);
      })
      .catch(() => {})
      .finally(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, [refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = async () => {
    const next = !enabled;
    setSaving(true);
    try {
      await api.patch("/rx-templates/settings", { enabled: next });
      setEnabled(next);
      onEnabledChange?.(next);
      toast.success(next ? "Prescription templates turned on" : "Prescription templates turned off");
    } catch (e) {
      toast.error(e.response?.data?.message || "Could not change the setting");
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) return null;

  return (
    <div className={`rx-bar card shadow-sm mb-3 ${enabled ? "rx-bar--on" : ""}`}>
      <div className="d-flex align-items-center gap-3 flex-wrap">
        <span className="rx-bar__icon" aria-hidden="true">⚡</span>
        <div className="flex-grow-1">
          <div className="fw-semibold">Prescription templates</div>
          <div className="small text-muted">
            {enabled
              ? "Pick a template to fill the diagnosis, medicines and tests in one click."
              : "Turn on to fill common prescriptions in one click."}
          </div>
        </div>
        <div className="form-check form-switch m-0">
          <input
            className="form-check-input rx-bar__switch"
            type="checkbox"
            role="switch"
            id="rx-switch"
            checked={enabled}
            disabled={saving}
            onChange={toggle}
          />
          <label className="form-check-label small" htmlFor="rx-switch">
            {enabled ? "On" : "Off"}
          </label>
        </div>
      </div>

      {enabled && (
        <div className="mt-3">
          {templates.length === 0 ? (
            <p className="small text-muted mb-0">
              No templates yet. Fill this report and press <strong>Save as template</strong>, or{" "}
              <Link to="/doctor/templates">create one</Link>.
            </p>
          ) : (
            <div className="d-flex flex-wrap gap-2 align-items-center">
              {templates.map((t) => (
                <button
                  type="button"
                  key={t._id}
                  className="btn btn-sm btn-outline-primary rx-chip"
                  title={t.diagnosis || t.name}
                  onClick={() => onApply(t)}
                >
                  {t.name}
                </button>
              ))}
              <Link to="/doctor/templates" className="small ms-1">
                Manage
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default RxTemplateBar;
