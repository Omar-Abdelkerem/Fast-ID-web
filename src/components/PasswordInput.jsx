// PasswordInput.jsx: controlled password input with a button to show or hide the text.
// Used by Login, Register, ResetPassword and ChangePassword pages.
import { useState } from "react";
import { useLanguage } from "../context/LanguageContext";

export default function PasswordInput({ id, name, value, onChange, autoComplete, hasError }) {
  const { t } = useLanguage();
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={isVisible ? "text" : "password"}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        aria-invalid={hasError ? "true" : undefined}
        dir="ltr"
        className="input pe-12 text-start"
      />
      <button
        type="button"
        onClick={() => setIsVisible(!isVisible)}
        aria-label={isVisible ? t("auth.password.hide") : t("auth.password.show")}
        className="absolute inset-y-0 end-0 flex items-center px-3 text-xs font-semibold text-muted hover:text-navy dark:hover:text-white"
      >
        <span className="material-icons text-[18px]" aria-hidden="true">
          {isVisible ? "visibility_off" : "visibility"}
        </span>
      </button>
    </div>
  );
}
