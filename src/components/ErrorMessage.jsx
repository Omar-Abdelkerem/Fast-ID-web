// ErrorMessage.jsx: translates an API error code and shows an alert box with an optional Retry button.
// Used by pages whenever loading data fails.
import { useLanguage } from "../context/LanguageContext";

export default function ErrorMessage({ code, onRetry }) {
  const { t } = useLanguage();
  const key = code ? "errors." + code : "errors.UNKNOWN";
  const translated = t(key);
  const message = translated !== key ? translated : t("errors.UNKNOWN");

  return (
    <div role="alert" className="card border-danger/30 bg-danger-bg/60 text-danger dark:border-[#ff8a80]/40 dark:bg-[#4a1f24]/60">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold">{message}</p>
        {onRetry ? (
          <button type="button" onClick={onRetry} className="btn-secondary btn-sm">
            {t("retry")}
          </button>
        ) : null}
      </div>
    </div>
  );
}
