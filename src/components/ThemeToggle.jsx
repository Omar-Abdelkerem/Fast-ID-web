// ThemeToggle.jsx: switches between light and dark mode without needing a React Context.
// Reads and writes localStorage.theme and toggles the "dark" class on <html>.
import { useState } from "react";
import { useLanguage } from "../context/LanguageContext";

export default function ThemeToggle({ variant = "light" }) {
  const { language } = useLanguage();
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains("dark"));

  function handleToggleClick() {
    const nextDark = !isDark;
    document.documentElement.classList.toggle("dark", nextDark);
    localStorage.setItem("theme", nextDark ? "dark" : "light");
    setIsDark(nextDark);
  }

  const label = isDark
    ? language === "ar" ? "التبديل إلى الوضع الفاتح" : "Switch to light mode"
    : language === "ar" ? "التبديل إلى الوضع الداكن" : "Switch to dark mode";

  const buttonClass =
    variant === "dark"
      ? "inline-flex items-center justify-center rounded-xl border border-white/25 bg-white/10 p-2 text-white hover:bg-white/20"
      : "inline-flex items-center justify-center rounded-xl border border-line bg-white p-2 text-navy hover:bg-sky dark:border-[#2f3670] dark:bg-[#1b2048] dark:text-sky dark:hover:bg-[#232963]";

  return (
    <button type="button" onClick={handleToggleClick} aria-pressed={isDark} aria-label={label} title={label} className={buttonClass}>
      <span className="material-icons text-[18px]" aria-hidden="true">
        {isDark ? "light_mode" : "dark_mode"}
      </span>
    </button>
  );
}
