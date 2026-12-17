import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import Navbar from "../../components/Navbar";

const EMPTY = {
  name: "",
  summary: "",
  tests: "",
  price: "",
  mrp: "",
  forGender: "any",
  ageText: "",
  preparation: "10–12 hours fasting. Water is allowed.",
  reportTime: "Reports in 24 hours",
  popular: false,
  order: 0,
};

const toForm = (p) => ({
  _id: p._id,
  name: p.name,
  summary: p.summary || "",
  tests: (p.tests || []).join("\n"),
  price: p.price,
  mrp: p.mrp ?? "",
  forGender: p.forGender || "any",
  ageText: p.ageText || "",
  preparation: p.preparation || "",
  reportTime: p.reportTime || "",
  popular: !!p.popular,
  order: p.order || 0,
});

// Admin: health check-up packages banana, daam badalna, band/chalu karna
const ManagePackages = () => {
  const [list, setList] = useState(null);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const formRef = useRef(null);

  const load = () =>
    api
      .get("/packages/admin/all")
      .then((r) => setList(r.data))
      .catch((e) => {
        toast.error(e.response?.data?.message || "Could not load packages");
        setList([]);
      });

  useEffect(() => {
    load();
  }, []);

  const open = (f) => {
    setForm(f);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = { ...form, tests: form.tests.split("\n") };
      if (form._id) await api.put(`/packages/${form._id}`, body);
      else await api.post("/packages", body);
      toast.success(form._id ? "Package updated" : "Package added");
      setForm(null);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (p) => {
    try {
      await api.patch(`/packages/${p._id}/active`, { isActive: !p.isActive });
      toast.success(p.isActive ? "Hidden from the website" : "Shown on the website");
      load();
    } catch (e) {
      toast.error(e.response?.data?.message || "Could not update");
    }
  };

  const addSamples = async () => {
    try {
      await api.post("/packages/admin/samples");
      toast.success("4 sample packages added. Please check the tests and prices.");
      load();
    } catch (e) {
      toast.error(e.response?.data?.message || "Could not add samples");
    }
  };

  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5" style={{ maxWidth: "1040px" }}>
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
          <div>
            <h3 className="mb-1">Health packages</h3>
            <p className="text-muted mb-0">Check-up packages patients can book and pay for on the website.</p>
          </div>
          <div className="d-flex gap-2">
            <Link to="/staff/checkups" className="btn btn-outline-secondary">Today's bookings</Link>
            {!form && <button className="btn btn-primary" onClick={() => open({ ...EMPTY })}>+ New package</button>}
          </div>
        </div>

        {form && (
          <form ref={formRef} className="card shadow-sm p-4 mb-4" onSubmit={save} style={{ scrollMarginTop: "80px" }}>
            <h5 className="mb-3">{form._id ? "Edit package" : "New package"}</h5>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label" htmlFor="pk-name">Name</label>
                <input id="pk-name" className="form-control" maxLength={80} required value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Full Body Checkup" />
              </div>
              <div className="col-md-6">
                <label className="form-label" htmlFor="pk-sum">Who is it for (one line)</label>
                <input id="pk-sum" className="form-control" maxLength={200} value={form.summary} onChange={(e) => set({ summary: e.target.value })} placeholder="e.g. Heart, liver, kidney and diabetes in one visit" />
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label" htmlFor="pk-price">Price (₹)</label>
                <input id="pk-price" type="number" min="1" className="form-control" required value={form.price} onChange={(e) => set({ price: e.target.value })} />
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label" htmlFor="pk-mrp">MRP if tests done separately (₹)</label>
                <input id="pk-mrp" type="number" min="0" className="form-control" value={form.mrp} onChange={(e) => set({ mrp: e.target.value })} />
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label" htmlFor="pk-g">For</label>
                <select id="pk-g" className="form-select" value={form.forGender} onChange={(e) => set({ forGender: e.target.value })}>
                  <option value="any">Everyone</option>
                  <option value="female">Women</option>
                  <option value="male">Men</option>
                </select>
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label" htmlFor="pk-age">Age</label>
                <input id="pk-age" className="form-control" maxLength={40} value={form.ageText} onChange={(e) => set({ ageText: e.target.value })} placeholder="e.g. 40+" />
              </div>
              <div className="col-12">
                <label className="form-label" htmlFor="pk-tests">Tests included (one per line)</label>
                <textarea id="pk-tests" className="form-control" rows={7} required value={form.tests} onChange={(e) => set({ tests: e.target.value })} placeholder={"Complete Blood Count (CBC)\nLipid Profile\nThyroid Profile"} />
                <div className="small text-muted mt-1">{form.tests.split("\n").filter((x) => x.trim()).length} tests</div>
              </div>
              <div className="col-md-6">
                <label className="form-label" htmlFor="pk-prep">Preparation</label>
                <input id="pk-prep" className="form-control" maxLength={300} value={form.preparation} onChange={(e) => set({ preparation: e.target.value })} />
              </div>
              <div className="col-md-4">
                <label className="form-label" htmlFor="pk-rt">Report time</label>
                <input id="pk-rt" className="form-control" maxLength={60} value={form.reportTime} onChange={(e) => set({ reportTime: e.target.value })} />
              </div>
              <div className="col-md-2">
                <label className="form-label" htmlFor="pk-order">Order</label>
                <input id="pk-order" type="number" className="form-control" value={form.order} onChange={(e) => set({ order: e.target.value })} />
              </div>
              <div className="col-12">
                <div className="form-check">
                  <input id="pk-pop" type="checkbox" className="form-check-input" checked={form.popular} onChange={(e) => set({ popular: e.target.checked })} />
                  <label className="form-check-label" htmlFor="pk-pop">Show a "Most booked" ribbon</label>
                </div>
              </div>
            </div>
            <p className="small text-muted mt-3 mb-0">Changing the price does not affect bookings that are already paid.</p>
            <div className="d-flex gap-2 mt-3">
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : form._id ? "Save changes" : "Add package"}</button>
              <button type="button" className="btn btn-link" onClick={() => setForm(null)}>Cancel</button>
            </div>
          </form>
        )}

        {list === null ? (
          <p>Loading...</p>
        ) : list.length === 0 ? (
          <div className="card p-4 text-center">
            <p className="mb-3 text-muted">No packages yet. Add your own, or start with 4 common packages and edit their tests and prices.</p>
            <div>
              <button className="btn btn-outline-primary" onClick={addSamples}>Add sample packages</button>
            </div>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table align-middle bg-white">
              <thead>
                <tr>
                  <th>Package</th>
                  <th>Price</th>
                  <th>Tests</th>
                  <th>Booked</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p._id} className={p.isActive ? "" : "text-muted"}>
                    <td>
                      <strong>{p.name}</strong> {p.popular && <span className="badge bg-warning text-dark ms-1">Most booked</span>}
                      <div className="small text-muted">{p.summary}</div>
                    </td>
                    <td>
                      ₹{p.price}
                      {p.mrp ? <div className="small text-muted"><s>₹{p.mrp}</s></div> : null}
                    </td>
                    <td>{p.tests.length}</td>
                    <td>
                      {p.sold}
                      {p.revenue > 0 && <div className="small text-muted">₹{p.revenue.toLocaleString("en-IN")}</div>}
                    </td>
                    <td>{p.isActive ? <span className="badge bg-success">On website</span> : <span className="badge bg-secondary">Hidden</span>}</td>
                    <td className="text-end text-nowrap">
                      <button className="btn btn-sm btn-outline-primary" onClick={() => open(toForm(p))}>Edit</button>
                      <button className="btn btn-sm btn-outline-secondary ms-1" onClick={() => toggle(p)}>{p.isActive ? "Hide" : "Show"}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
};

export default ManagePackages;
