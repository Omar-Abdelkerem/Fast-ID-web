// Forbidden.jsx: 403 access-denied screen shown when a user opens a page meant for another role.
// Used by ProtectedRoute and by the /forbidden route in App.jsx.
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { getRoleHome } from "../utils/roles";

export default function Forbidden() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const homePath = user ? getRoleHome(user.role) : "/";

  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="card max-w-md text-center">
        <p className="font-heading text-5xl font-bold text-danger">403</p>
        <h1 className="mt-3 font-heading text-xl font-bold text-navy dark:text-white">
          {t("pages.forbiddenTitle")}
        </h1>
        <p className="mt-2 text-sm text-muted">{t("pages.forbiddenMessage")}</p>
        <Link to={homePath} className="btn-primary mt-6">
          {user ? t("app.goToDashboard") : t("buttons.goHome")}
        </Link>
      </div>
    </div>
  );
}
