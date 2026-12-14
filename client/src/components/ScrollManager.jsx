import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

// Har page visit ki scroll position yahan save hoti hai (tab band hone tak yaad rehti hai)
const KEY = "hms-scroll";
const read = () => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};
const save = (key, y) => {
  try {
    const all = read();
    all[key] = y;
    const keys = Object.keys(all);
    if (keys.length > 50) delete all[keys[0]]; // purani entries hatao, storage chhota rahe
    sessionStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* private mode mein storage band ho sakta hai, tab bas restore nahi hoga */
  }
};

/*
  Scroll ke niyam:
  - Link / menu click (PUSH)  -> page hamesha upar se
  - Browser Back / Forward (POP) -> wahin jahan pehle chhoda tha
  - Same page par sirf URL badla (REPLACE, jaise Doctors page ke filters) -> scroll mat chhedo
*/
const ScrollManager = () => {
  const location = useLocation();
  const navType = useNavigationType();
  const prevPath = useRef(location.pathname);

  // Browser ka apna restore band, warna dono takraate hain
  useEffect(() => {
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
  }, []);

  // Is page par scroll karte waqt position save karte raho
  useEffect(() => {
    let t;
    let lastY = null;
    const onScroll = () => {
      lastY = window.scrollY; // abhi ki position yaad rakho
      clearTimeout(t);
      t = setTimeout(() => { save(location.key, lastY); lastY = null; }, 120);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(t);
      // Jo position save hone se reh gayi thi woh save karo. Yahan window.scrollY nahi lete,
      // kyunki tab tak naya page upar scroll kar chuka hota hai.
      if (lastY !== null) save(location.key, lastY);
      window.removeEventListener("scroll", onScroll);
    };
  }, [location.key]);

  useLayoutEffect(() => {
    const samePage = prevPath.current === location.pathname;
    prevPath.current = location.pathname;

    if (navType === "POP") {
      const y = read()[location.key];
      if (!y) return;
      // Page ka data (doctors list waghera) baad mein load hota hai, isliye
      // tab tak koshish karte hain jab tak page itna lamba na ho jaaye (max 2 second)
      let frame;
      const start = performance.now();
      const tryScroll = () => {
        const maxY = document.documentElement.scrollHeight - window.innerHeight;
        window.scrollTo(0, Math.min(y, maxY));
        if (maxY < y && performance.now() - start < 2000) frame = requestAnimationFrame(tryScroll);
      };
      tryScroll();
      // User ne khud scroll kiya to koshish band
      const stop = () => cancelAnimationFrame(frame);
      window.addEventListener("wheel", stop, { once: true, passive: true });
      window.addEventListener("touchstart", stop, { once: true, passive: true });
      return () => {
        stop();
        window.removeEventListener("wheel", stop);
        window.removeEventListener("touchstart", stop);
      };
    }

    if (navType === "REPLACE" && samePage) return;

    // #section wale link par us section tak le jao, warna upar
    if (location.hash) {
      const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (el) return el.scrollIntoView();
    }
    window.scrollTo(0, 0);
  }, [location.key]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
};

export default ScrollManager;
