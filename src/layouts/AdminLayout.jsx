// AdminLayout.jsx: dark navy sidebar and top bar for logged-in ADMIN pages.
// Hides navigation and NotificationBell while user.mustChangePassword is true.
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import BrandLogo from "../components/BrandLogo";
import LanguageToggle from "../components/LanguageToggle";
import NotificationBell from "../components/NotificationBell";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import DevRoleBar from "../mock/DevRoleBar";

const adminLinks = [
  { to: "/admin", labelKey: "adminDashboard.nav.dashboard", icon: "dashboard", end: true },
  { to: "/admin/applications", labelKey: "adminReview.nav.title", icon: "assignment" },
  { to: "/admin/services", labelKey: "nav.services", icon: "category" },
  { to: "/admin/deliveries", labelKey: "nav.deliveries", icon: "local_shipping" },
  { to: "/admin/staff", labelKey: "nav.staff", icon: "badge" },
  { to: "/admin/citizens", labelKey: "nav.citizens", icon: "group" },
  { to: "/admin/audit-logs", labelKey: "nav.auditLogs", icon: "history" },
  { to: "/admin/settings", labelKey: "nav.settings", icon: "settings" },
  { to: "/notifications", labelKey: "nav.notifications", icon: "notifications" },
  { to: "/profile", labelKey: "nav.profile", icon: "person" },
];

export function AdminLayout({ children }) {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const mustChange = Boolean(user && user.mustChangePassword);

  async function handleLogoutClick() {
    await logout();
    navigate("/login", { replace: true });
  }

  function renderNavLinks() {
    if (mustChange) {
      return (
        <NavLink to="/change-password" onClick={() => setIsDrawerOpen(false)} className="flex items-center gap-3 rounded-xl bg-blue px-3.5 py-2.5 text-sm font-semibold text-white">
          <span className="material-icons text-[18px]" aria-hidden="true">lock</span>
          <span>{t("nav.changePassword")}</span>
        </NavLink>
      );
    }
    return adminLinks.map((item) => (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onClick={() => setIsDrawerOpen(false)}
        className={({ isActive }) =>
          "flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors " +
          (isActive ? "bg-blue text-white" : "text-white/80 hover:bg-white/10 hover:text-white")
        }
      >
        <span className="material-icons text-[18px]" aria-hidden="true">{item.icon}</span>
        <span>{t(item.labelKey)}</span>
      </NavLink>
    ));
  }

  return (
    <div className="flex min-h-screen flex-col bg-page text-navy dark:bg-[#111533] dark:text-sky">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 btn-primary btn-sm">
        {t("app.skipToContent")}
      </a>

      <div className="flex flex-1">
        <aside className="hidden w-64 shrink-0 flex-col bg-navy p-4 text-white lg:flex">
          <div className="mb-6 px-2 pt-1"><Link to="/admin"><BrandLogo variant="dark" /></Link></div>
          <nav className="flex-1 space-y-1">{renderNavLinks()}</nav>
          <button type="button" onClick={handleLogoutClick} className="mt-4 flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white/80 hover:bg-white/10 hover:text-white">
            <span className="material-icons text-[18px]" aria-hidden="true">logout</span>
            <span>{t("logout")}</span>
          </button>
        </aside>

        {isDrawerOpen ? (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div className="flex w-64 flex-col bg-navy p-4 text-white shadow-xl">
              <div className="mb-6 flex items-center justify-between">
                <BrandLogo variant="dark" />
                <button type="button" onClick={() => setIsDrawerOpen(false)} aria-label={t("buttons.close")} className="px-2 py-1 text-white">✕</button>
              </div>
              <nav className="flex-1 space-y-1 overflow-y-auto">{renderNavLinks()}</nav>
              <button type="button" onClick={handleLogoutClick} className="mt-4 flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white/80 hover:bg-white/10">
                <span className="material-icons text-[18px]" aria-hidden="true">logout</span>
                <span>{t("logout")}</span>
              </button>
            </div>
            <div className="flex-1 bg-navy/50" onClick={() => setIsDrawerOpen(false)} />
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-white px-4 py-3 dark:border-[#2f3670] dark:bg-[#1b2048]">
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setIsDrawerOpen(true)} aria-label={t("buttons.openMenu")} className="rounded-lg p-1.5 text-navy hover:bg-sky lg:hidden dark:text-white">
                <span className="material-icons" aria-hidden="true">menu</span>
              </button>
              <span className="text-sm font-bold text-navy dark:text-white">{user ? user.fullName : ""}</span>
            </div>
            <div className="flex items-center gap-2">
              {!mustChange ? <NotificationBell /> : null}
              <ThemeToggle />
              <LanguageToggle />
            </div>
          </header>

          {mustChange ? (
            <div role="alert" className="bg-warning-bg px-4 py-2.5 text-sm font-semibold text-warning-dark">
              {t("nav.passwordChangeRequiredBanner")}
            </div>
          ) : null}

          <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
            {children}
          </main>
        </div>
      </div>
      <DevRoleBar />
    </div>
  );
}

export default AdminLayout;
