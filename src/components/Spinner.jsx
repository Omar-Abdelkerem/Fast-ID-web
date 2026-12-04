// Spinner.jsx: accessible loading circle shown while a page or button waits for data.
// Used across almost every page and inside ProtectedRoute.
import { useLanguage } from "../context/LanguageContext";

const sizeStyles = {
  sm: "h-4 w-4 border-2",
  md: "h-7 w-7 border-[3px]",
  lg: "h-10 w-10 border-4",
};

export function Spinner({ size = "md" }) {
  const { t } = useLanguage();
  const circleClass = sizeStyles[size] || sizeStyles.md;

  return (
    <div role="status" aria-live="polite" className="flex items-center justify-center py-8">
      <span className={"inline-block animate-spin rounded-full border-line border-t-blue " + circleClass} />
      <span className="sr-only">{t("loading")}</span>
    </div>
  );
}

export default Spinner;
