// AgentLayout.jsx: mobile-first top bar and bottom navigation tabs for delivery AGENT pages.
// Hides NotificationBell and extra tabs while user.mustChangePassword is true.
import { Link, NavLink, useNavigate } from "react-router-dom";
import BrandLogo from "../components/BrandLogo";
import LanguageToggle from "../components/LanguageToggle";
import NotificationBell from "../components/NotificationBell";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import DevRoleBar from "../mock/DevRoleBar";

const agentTabs = [
  { to: "/agent/deliveries", labelKey: "nav.deliveries", icon: "local_shipping" },
  { to: "/notifications", labelKey: "nav.notifications", icon: "notifications" },
  { to: "/profile", labelKey: "nav.profile", icon: "person" },
];

export function AgentLayout({ children }) {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const mustChange = Boolean(user && user.mustChangePassword);

  async function handleLogoutClick() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col bg-page pb-16 text-navy dark:bg-[#111533] dark:text-sky">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 btn-primary btn-sm">
        {t("app.skipToContent")}
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-white px-4 py-3 dark:border-[#2f3670] dark:bg-[#1b2048]">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2">
          <Link to="/agent/deliveries"><BrandLogo /></Link>
          <div className="flex items-center gap-2">
            {!mustChange ? <NotificationBell /> : null}
            <ThemeToggle />
            <LanguageToggle />
            <button type="button" onClick={handleLogoutClick} className="btn-secondary btn-sm">
              {t("logout")}
            </button>
          </div>
        </div>
      </header>

      {mustChange ? (
        <div role="alert" className="bg-warning-bg px-4 py-2.5 text-center text-sm font-semibold text-warning-dark">
          {t("nav.passwordChangeRequiredBanner")}
        </div>
      ) : null}

      <main id="main-content" className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">
        {children}
      </main>

      <DevRoleBar />

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white dark:border-[#2f3670] dark:bg-[#1b2048]">
        <div className="mx-auto flex max-w-2xl items-center justify-around py-2">
          {mustChange ? (
            <NavLink to="/change-password" className="flex flex-col items-center gap-0.5 text-xs font-semibold text-blue">
              <span className="material-icons text-[20px]" aria-hidden="true">lock</span>
              <span>{t("nav.changePassword")}</span>
            </NavLink>
          ) : (
            agentTabs.map((tab) => (
              <NavLink
                key={tab.to}
                to={tab.to}
                className={({ isActive }) =>
                  "flex flex-col items-center gap-0.5 text-xs font-semibold " +
                  (isActive ? "text-blue dark:text-[#8da0ff]" : "text-muted hover:text-navy dark:hover:text-white")
                }
              >
                <span className="material-icons text-[20px]" aria-hidden="true">{tab.icon}</span>
                <span>{t(tab.labelKey)}</span>
              </NavLink>
            ))
          )}
        </div>
      </nav>
    </div>
  );
}

export default AgentLayout;
