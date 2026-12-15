import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HOSPITAL } from "../config/hospitalInfo";
import { tiltHandlers } from "../utils/tilt";
import { useLang } from "../i18n/LangContext";

// Photos config/hospitalInfo.js ke "gallery" se aati hain (wahin nayi photo jodo)

const tilt = tiltHandlers(10);

// ---------- Pop-up (lightbox) ----------
const Lightbox = ({ images, index, onClose, onMove }) => {
  const closeRef = useRef(null);
  const touch = useRef(null);
  const img = images[index];

  useEffect(() => {
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // peeche ka page scroll na ho
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onMove(1);
      if (e.key === "ArrowLeft") onMove(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [onClose, onMove]);

  // Phone par swipe se agli / pichli photo
  const onTouchStart = (e) => (touch.current = e.touches[0].clientX);
  const onTouchEnd = (e) => {
    if (touch.current == null) return;
    const dx = e.changedTouches[0].clientX - touch.current;
    if (Math.abs(dx) > 50) onMove(dx < 0 ? 1 : -1);
    touch.current = null;
  };

  const { t } = useLang();
  return createPortal(
    <div
      className="pub-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={t(img.caption)}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <button ref={closeRef} type="button" className="pub-lightbox__close" onClick={onClose} aria-label={t("Close photo")}>
        ✕
      </button>
      {images.length > 1 && (
        <>
          <button type="button" className="pub-lightbox__nav pub-lightbox__nav--prev" onClick={() => onMove(-1)} aria-label={t("Previous photo")}>‹</button>
          <button type="button" className="pub-lightbox__nav pub-lightbox__nav--next" onClick={() => onMove(1)} aria-label={t("Next photo")}>›</button>
        </>
      )}
      <figure className="pub-lightbox__figure" key={index}>
        <img src={img.url} alt={t(img.caption)} />
        <figcaption>
          <span>{t(img.caption)}</span>
          <span className="pub-lightbox__count">{index + 1} / {images.length}</span>
        </figcaption>
      </figure>
    </div>,
    document.body
  );
};

const Gallery = () => {
  const { t } = useLang();
  const [broken, setBroken] = useState({});
  const images = (HOSPITAL.gallery || []).filter((g) => g.url && !broken[g.url]);
  const [open, setOpen] = useState(null);

  const close = useCallback(() => setOpen(null), []);
  const move = useCallback((d) => setOpen((i) => (i == null ? i : (i + d + images.length) % images.length)), [images.length]);

  if (!images.length) return null;

  return (
    <>
      <div className={`pub-mosaic pub-mosaic--${Math.min(images.length, 7)}`}>
        {images.map((img, i) => (
          <button
            type="button"
            key={img.url}
            className="pub-photo"
            onClick={() => setOpen(i)}
            {...tilt}
            aria-label={`${t("Open photo:")} ${t(img.caption)}`}
          >
            <span className="pub-photo__inner">
              <img
                src={img.url}
                alt=""
                loading="lazy"
                onError={() => setBroken((b) => ({ ...b, [img.url]: true }))}
              />
              <span className="pub-photo__glare" aria-hidden="true" />
              <span className="pub-photo__caption">{t(img.caption)}</span>
              <span className="pub-photo__zoom" aria-hidden="true">⤢</span>
            </span>
          </button>
        ))}
      </div>
      {open != null && images[open] && <Lightbox images={images} index={open} onClose={close} onMove={move} />}
    </>
  );
};

export default Gallery;
