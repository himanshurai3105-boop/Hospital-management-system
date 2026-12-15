import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import HI from "./hi";

// Hindi / English. English text hi "key" hai: t("Book appointment") Hindi mein ho to Hindi, warna wahi English.
// {name} jaise hisse vars se bharte hain: t("{n} doctors", { n: 5 })
const KEY = "hms-lang";
const LangContext = createContext(null);

const fill = (text, vars) => (vars ? text.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m)) : text);

const readLang = () => {
  try {
    return localStorage.getItem(KEY) === "hi" ? "hi" : "en";
  } catch {
    return "en";
  }
};

export const LangProvider = ({ children }) => {
  const [lang, setLangState] = useState(readLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l) => {
    const next = l === "hi" ? "hi" : "en";
    setLangState(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* storage band ho to bas is visit tak yaad rahega */
    }
  }, []);

  const t = useCallback(
    (text, vars) => fill(lang === "hi" && HI[text] ? HI[text] : text, vars),
    [lang]
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
};

// Provider ke bahar (jaise tests) bhi toote nahi: English
const FALLBACK = { lang: "en", setLang: () => {}, t: (text, vars) => fill(text, vars) };
export const useLang = () => useContext(LangContext) || FALLBACK;
