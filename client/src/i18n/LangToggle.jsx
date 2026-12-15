import { useLang } from "./LangContext";

// Ek button: English mein "हिंदी" dikhta hai, Hindi mein "English"
const LangToggle = ({ className = "" }) => {
  const { lang, setLang } = useLang();
  const toHindi = lang !== "hi";
  return (
    <button
      type="button"
      className={`lang-toggle ${className}`}
      onClick={() => setLang(toHindi ? "hi" : "en")}
      lang={toHindi ? "hi" : "en"}
      aria-label={toHindi ? "हिंदी में देखें (View in Hindi)" : "View in English (अंग्रेज़ी में देखें)"}
      title={toHindi ? "हिंदी में देखें" : "View in English"}
    >
      <span aria-hidden="true" className="lang-toggle__icon">अ</span>
      {toHindi ? "हिंदी" : "English"}
    </button>
  );
};

export default LangToggle;
