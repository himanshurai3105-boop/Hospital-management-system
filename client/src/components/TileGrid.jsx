import { useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import Tilt from "./Tilt";

const COLORS = ["blue", "purple", "teal", "orange", "green", "pink", "slate", "red"];

// Jo tile usi page ka hai jis par user abhi hai, us par click karne se
// page neeche us page ke content tak scroll hota hai (warna click par kuch nahi hota tha)
const TileGrid = ({ tiles }) => {
  const { pathname } = useLocation();
  const gridRef = useRef(null);

  const goToContent = (e) => {
    e.preventDefault();
    const grid = gridRef.current;
    if (!grid) return;
    const navH = document.querySelector(".navbar")?.offsetHeight || 0;
    const y = grid.getBoundingClientRect().bottom + window.scrollY - navH + 8;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: y, behavior: smooth ? "smooth" : "auto" });
  };

  return (
    <div className="row g-3 g-md-4" ref={gridRef}>
      {tiles.map((t, i) => {
        const current = t.to === pathname;
        return (
          <div className="col-6 col-md-4 col-xl-3" key={t.to}>
            <Tilt>
              <Link
                to={t.to}
                onClick={current ? goToContent : undefined}
                aria-current={current ? "page" : undefined}
                className={`tile tile--${t.color || COLORS[i % COLORS.length]}${current ? " tile--current" : ""}`}
              >
                <span className="tile__icon">{t.icon}</span>
                {current && <span className="tile__here">You are here</span>}
                <h6 className="tile__title">{t.title}</h6>
                <p className="tile__text">{t.text}</p>
              </Link>
            </Tilt>
          </div>
        );
      })}
    </div>
  );
};

export default TileGrid;
