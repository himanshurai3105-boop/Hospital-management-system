import { DAYS, fmt12 } from "../utils/doctorSchedule";

// Website par dikhne wali doctor ki jaankari: admin (Manage Doctors) aur doctor (My Profile) dono yahi form use karte hain.
// (helpers: utils/doctorSchedule.js)
// value = { qualifications, designation, about, languages (comma wali line), availableDays: [], sessions: [{start,end}] }
const DoctorProfileFields = ({ value, onChange }) => {
  const set = (patch) => onChange({ ...value, ...patch });
  const toggleDay = (day) =>
    set({
      availableDays: value.availableDays.includes(day)
        ? value.availableDays.filter((x) => x !== day)
        : DAYS.filter((x) => x === day || value.availableDays.includes(x)),
    });
  const setSession = (i, patch) => set({ sessions: value.sessions.map((s, j) => (j === i ? { ...s, ...patch } : s)) });

  return (
    <div className="doc-profile-fields">
      <div className="row g-3">
        <div className="col-md-6">
          <label className="form-label">Designation</label>
          <input
            className="form-control"
            maxLength={80}
            placeholder="e.g. Consultant Cardiologist"
            value={value.designation}
            onChange={(e) => set({ designation: e.target.value })}
          />
        </div>
        <div className="col-md-6">
          <label className="form-label">Languages spoken</label>
          <input
            className="form-control"
            placeholder="e.g. Hindi, English"
            value={value.languages}
            onChange={(e) => set({ languages: e.target.value })}
          />
        </div>
        <div className="col-12">
          <label className="form-label">Degrees and colleges</label>
          <input
            className="form-control"
            maxLength={300}
            placeholder="e.g. MBBS (KGMU, Lucknow), MD Medicine (AIIMS, Delhi)"
            value={value.qualifications}
            onChange={(e) => set({ qualifications: e.target.value })}
          />
        </div>
        <div className="col-12">
          <label className="form-label">About (shown on the doctor's page)</label>
          <textarea
            className="form-control"
            rows={3}
            maxLength={800}
            placeholder="Areas of interest, special procedures, past hospitals…"
            value={value.about}
            onChange={(e) => set({ about: e.target.value })}
          />
        </div>

        <div className="col-12">
          <label className="form-label d-block">OPD days</label>
          <div className="d-flex flex-wrap gap-2">
            {DAYS.map((day) => (
              <button
                type="button"
                key={day}
                className={`btn btn-sm ${value.availableDays.includes(day) ? "btn-primary" : "btn-outline-secondary"}`}
                aria-pressed={value.availableDays.includes(day)}
                onClick={() => toggleDay(day)}
              >
                {day}
              </button>
            ))}
          </div>
        </div>

        <div className="col-12">
          <label className="form-label d-block">OPD timings (up to 3)</label>
          {value.sessions.length === 0 && (
            <p className="small text-muted mb-2">No timings added. The website will show the shift timings instead.</p>
          )}
          {value.sessions.map((s, i) => (
            <div key={i} className="d-flex align-items-center gap-2 mb-2 flex-wrap">
              <input
                type="time"
                className="form-control"
                style={{ width: "140px" }}
                value={s.start}
                aria-label={`Timing ${i + 1} from`}
                onChange={(e) => setSession(i, { start: e.target.value })}
              />
              <span>to</span>
              <input
                type="time"
                className="form-control"
                style={{ width: "140px" }}
                value={s.end}
                aria-label={`Timing ${i + 1} to`}
                onChange={(e) => setSession(i, { end: e.target.value })}
              />
              {s.start && s.end && <small className="text-muted">{fmt12(s.start)} – {fmt12(s.end)}</small>}
              <button
                type="button"
                className="btn btn-sm btn-outline-danger"
                aria-label={`Remove timing ${i + 1}`}
                onClick={() => set({ sessions: value.sessions.filter((_, j) => j !== i) })}
              >
                ✕
              </button>
            </div>
          ))}
          {value.sessions.length < 3 && (
            <button
              type="button"
              className="btn btn-sm btn-outline-primary"
              onClick={() => set({ sessions: [...value.sessions, { start: "10:00", end: "14:00" }] })}
            >
              + Add timing
            </button>
          )}
          <p className="small text-muted mt-2 mb-0">
            These days and timings are shown on the website. Online booking still follows the doctor's shift.
          </p>
        </div>
      </div>
    </div>
  );
};

export default DoctorProfileFields;
