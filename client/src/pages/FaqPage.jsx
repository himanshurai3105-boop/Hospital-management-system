import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import PublicNavbar from "../components/PublicNavbar";
import SiteFooter from "../components/SiteFooter";
import InquiryForm from "../components/InquiryForm";
import { FAQS as DEFAULT_FAQS } from "../data/faqs";

const fromDefaults = DEFAULT_FAQS.map((f) => ({ id: f.q, cat: f.cat, q: f.q, a: f.a }));

const FaqPage = () => {
  const [faqs, setFaqs] = useState(fromDefaults);
  const [cat, setCat] = useState("All");
  const [term, setTerm] = useState("");
  const [openKey, setOpenKey] = useState(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await api.get("/faqs");
        if (alive && res.data.configured) {
          setFaqs(res.data.items.map((i) => ({ id: i._id, cat: i.category, q: i.question, a: i.answer })));
        }
      } catch (e) {
        /* server na mile to code wale FAQ dikhte rahenge */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const categories = useMemo(() => ["All", ...new Set(faqs.map((f) => f.cat))], [faqs]);

  useEffect(() => {
    if (cat !== "All" && !categories.includes(cat)) setCat("All");
  }, [categories, cat]);

  const shown = useMemo(() => {
    const t = term.trim().toLowerCase();
    return faqs.filter(
      (f) => (cat === "All" || f.cat === cat) && (!t || f.q.toLowerCase().includes(t) || f.a.toLowerCase().includes(t))
    );
  }, [faqs, cat, term]);

  return (
    <div className="pub">
      <PublicNavbar />

      <header className="pub-pagehead">
        <div className="container">
          <div className="pub-crumbs"><Link to="/">Home</Link> / FAQ</div>
          <h1>Frequently Asked Questions</h1>
          <p>Quick answers about booking, payments, reports and medicines. Can't find yours? Ask us on the right.</p>
        </div>
      </header>

      <div className="container py-4 py-md-5">
        <div className="row g-4">
          <div className="col-lg-7">
            <input
              className="form-control mb-3"
              placeholder="🔍 Search a question"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
            <div className="faq-cats">
              {categories.map((c) => (
                <button key={c} type="button" className={`faq-cat${cat === c ? " is-active" : ""}`} onClick={() => setCat(c)}>
                  {c}
                </button>
              ))}
            </div>

            {shown.length === 0 && (
              <div className="card p-4 text-center text-muted">
                No matching question. Please send us your question using the form.
              </div>
            )}

            {shown.map((f) => {
              const open = openKey === f.id;
              return (
                <div key={f.id} className={`faq-item${open ? " is-open" : ""}`}>
                  <button type="button" className="faq-q" aria-expanded={open} onClick={() => setOpenKey(open ? null : f.id)}>
                    <span>{f.q}</span>
                    <span className="faq-plus" aria-hidden="true">+</span>
                  </button>
                  <div className="faq-a">
                    <div><p>{f.a}</p></div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="col-lg-5">
            <div className="side-sticky">
              <InquiryForm source="faq" title="Didn't find your answer?" subtitle="Write to us and our team will reply by phone or email." />
            </div>
          </div>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
};

export default FaqPage;