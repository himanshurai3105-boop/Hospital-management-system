import { useState } from "react";
import { Link } from "react-router-dom";
import PublicNavbar from "../components/PublicNavbar";
import SiteFooter from "../components/SiteFooter";
import Departments from "../components/public/Departments";
import Icon from "../components/public/Icon";
import { useAuth } from "../context/AuthContext";
import { bookLink } from "../utils/publicLinks";
import { getHomeLink } from "../utils/homeRoute";
import { useLang } from "../i18n/LangContext";

// Har speciality ka card us speciality ke doctors (Doctors page) par le jaata hai
const SpecialitiesPage = () => {
  const { user, loading } = useAuth();
  const staff = !loading && user && user.role !== "patient";
  const { t } = useLang();
  const [query, setQuery] = useState("");

  return (
    <div className="pub">
      <PublicNavbar />

      <header className="pub-pagehead">
        <div className="container">
          <div className="pub-crumbs"><Link to="/">{t("Home")}</Link> / {t("Specialities")}</div>
          <h1>{t("Our specialities")}</h1>
          <p>
            {t("Choose a speciality to see its doctors, their timings and fees. Some departments take same-day tokens, others see you at a booked date and time.")}
          </p>
        </div>
      </header>

      <main>
        <section className="pub-section">
          <div className="container">
            <div className="pub-filters pub-filters--single">
              <label className="pub-search">
                <Icon name="stethoscope" size={20} />
                <input
                  type="search"
                  placeholder={t("Search a speciality or problem (for example: heart, skin, child, bones)")}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label={t("Search specialities")}
                />
              </label>
            </div>
            <Departments query={query} onClear={() => setQuery("")} />
          </div>
        </section>

        <section className="pub-section pt-0">
          <div className="container">
            <div className="pub-cta">
              <div>
                <h2>{t("Not sure where to start?")}</h2>
                <p>{t("Book a General Medicine token. The doctor will guide you to the right specialist if needed.")}</p>
              </div>
              <Link to={staff ? getHomeLink(user) : bookLink(user, "daily")} className="pub-btn pub-btn--light">
                {staff ? t("Go to my dashboard") : t("Book an OPD token")}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
};

export default SpecialitiesPage;
