// LanguageToggle.jsx: switches the app between Arabic (RTL) and English (LTR).
// Used in the headers of PublicLayout, CitizenLayout, AdminLayout and AgentLayout.
import { useLanguage } from "../context/LanguageContext";

export default function LanguageToggle({ variant = "light" }) {
  const { language, toggleLanguage } = useLanguage();
  const nextLabel = language === "ar" ? "EN" : "عربي";

  const buttonClass =
    variant === "dark"
      ? "inline-flex items-center justify-center rounded-xl border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
      : "inline-flex items-center justify-center rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-bold text-navy hover:bg-sky dark:border-[#2f3670] dark:bg-[#1b2048] dark:text-sky dark:hover:bg-[#232963]";

  return (
    <button type="button" onClick={toggleLanguage} className={buttonClass}>
      {nextLabel}
    </button>
  );
}
