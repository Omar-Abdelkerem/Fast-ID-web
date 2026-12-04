// LanguageContext: keeps the current language (Arabic by default) for the whole app.
// It gives every page t(key) to get a text and localize(value) for API objects like { ar, en }.
// Used by main.jsx (LanguageProvider) and by any component through useLanguage().
import { createContext, useContext, useEffect, useState } from "react";
import ar from "../locales/ar";
import en from "../locales/en";

const translations = { ar: ar, en: en };
const LanguageContext = createContext(null);

// Read the saved language once when the app starts. Anything else means Arabic.
function getSavedLanguage() {
  if (localStorage.getItem("fastid_lang") === "en") {
    return "en";
  }
  return "ar";
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(getSavedLanguage());

  // Every time the language changes: remember it and flip the page direction.
  useEffect(() => {
    localStorage.setItem("fastid_lang", language);
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);

  // Returns the text for a key, or the key itself when it is missing.
  function t(key) {
    const text = translations[language][key];
    if (text === undefined) {
      return key;
    }
    return text;
  }

  // The API sends some texts as { ar: "...", en: "..." }. Pick the current language.
  function localize(value) {
    if (!value) return "";
    if (typeof value === "string") return value;
    return value[language] || value.ar || value.en || "";
  }

  function toggleLanguage() {
    setLanguage(language === "ar" ? "en" : "ar");
  }

  const isRtl = language === "ar";

  return (
    <LanguageContext.Provider value={{ language, isRtl, setLanguage, toggleLanguage, t, localize }}>
      {children}
    </LanguageContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage() {
  return useContext(LanguageContext);
}
