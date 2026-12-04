// NotFound.jsx: 404 screen shown when no route matches the URL.
// Wraps itself in RoleLayout when logged in, or PublicLayout when logged out.
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import PublicLayout from "../layouts/PublicLayout";
import RoleLayout from "../layouts/RoleLayout";
import { getRoleHome } from "../utils/roles";

export default function NotFound() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const homePath = user ? getRoleHome(user.role) : "/";

  const content = (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="card max-w-md text-center">
        <p className="font-heading text-5xl font-bold text-blue">404</p>
        <h1 className="mt-3 font-heading text-xl font-bold text-navy dark:text-white">
          {t("pages.notFoundTitle")}
        </h1>
        <p className="mt-2 text-sm text-muted">{t("pages.notFoundMessage")}</p>
        <Link to={homePath} className="btn-primary mt-6">
          {user ? t("app.goToDashboard") : t("buttons.goHome")}
        </Link>
      </div>
    </div>
  );

  if (user) return <RoleLayout>{content}</RoleLayout>;
  return <PublicLayout>{content}</PublicLayout>;
}
