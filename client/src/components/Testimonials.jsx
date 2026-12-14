import { useState, useEffect } from "react";
import api from "../services/api";
import { drName } from "../utils/publicLinks";

// Patients ke asli reviews (4-5 star), jo unhone appointment ke baad diye
const Testimonials = ({ title = "What patients say" }) => {
  const [items, setItems] = useState([]);

  useEffect(() => {
    let alive = true;
    api
      .get("/feedback/recent")
      .then((res) => alive && setItems(res.data.filter((t) => t.comment).slice(0, 3)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <section className="pub-section pub-section--tint">
      <div className="container">
        <div className="pub-head">
          <h2>{title}</h2>
          <p>Reviews are written by patients from their account after a completed appointment.</p>
        </div>
        <div className="pub-quotes">
          {items.map((t) => (
            <figure className="pub-quote" key={t._id}>
              <div className="stars" aria-label={`${t.rating} out of 5`}>{"★".repeat(t.rating)}</div>
              <blockquote>“{t.comment}”</blockquote>
              <figcaption>
                <b>{t.patient?.name}</b>
                Saw {drName(t.doctor?.name)}, {t.doctor?.specialization}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
