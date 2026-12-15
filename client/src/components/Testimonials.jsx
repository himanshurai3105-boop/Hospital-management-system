import { useState, useEffect } from "react";
import api from "../services/api";
import { drName } from "../utils/publicLinks";
import { useLang } from "../i18n/LangContext";

// Patients ke asli reviews (4-5 star), jo unhone appointment ke baad diye
const Testimonials = ({ title }) => {
  const { t } = useLang();
  const [items, setItems] = useState([]);

  useEffect(() => {
    let alive = true;
    api
      .get("/feedback/recent")
      .then((res) => alive && setItems(res.data.filter((q) => q.comment).slice(0, 3)))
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
          <h2>{title || t("What patients say")}</h2>
          <p>{t("Reviews are written by patients from their account after a completed appointment.")}</p>
        </div>
        <div className="pub-quotes">
          {items.map((q) => (
            <figure className="pub-quote" key={q._id}>
              <div className="stars" aria-label={t("{n} out of 5", { n: q.rating })}>{"★".repeat(q.rating)}</div>
              <blockquote>“{q.comment}”</blockquote>
              <figcaption>
                <b>{q.patient?.name}</b>
                {t("Saw {doctor}, {spec}", { doctor: drName(q.doctor?.name), spec: t(q.doctor?.specialization || "") })}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
