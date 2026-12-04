// PublicLayout.jsx: header, announcement banner, main area and support footer for public & auth pages.
// Used by Landing, Services, ServiceDetail, Login, Register, Forgot/ResetPassword and Verify pages.
import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { getSettings } from "../api/settings";
import BrandLogo from "../components/BrandLogo";
import LanguageToggle from "../components/LanguageToggle";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import DevRoleBar from "../mock/DevRoleBar";
import { getRoleHome } from "../utils/roles";

export function PublicLayout({ children }) {
  const { user } = useAuth();
  const { t, localize } = useLanguage();
  const [settings, setSettings] = useState(null);
  const [isDismissed, setIsDismissed] = useState(false);

  async function loadSettings() {
    try {
      const result = await getSettings();
      setSettings(result.data);
      const key = "fastid_ann_" + (result.data.updatedAt || "");
      if (sessionStorage.getItem(key) === "1") setIsDismissed(true);
    } catch {
      // Public settings are optional; never block public pages.
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  function handleDismissAnnouncement() {
    if (settings) sessionStorage.setItem("fastid_ann_" + (settings.updatedAt || ""), "1");
    setIsDismissed(true);
  }

  const announcementText = settings && settings.announcement ? localize(settings.announcement) : "";

  return (
    <div className="flex min-h-screen flex-col bg-page text-navy dark:bg-[#111533] dark:text-sky">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 btn-primary btn-sm">
        {t("app.skipToContent")}
      </a>

      {announcementText && !isDismissed ? (
        <div role="status" className="bg-navy px-4 py-2.5 text-sm text-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <p>{announcementText}</p>
            <button type="button" onClick={handleDismissAnnouncement} aria-label={t("app.announcementDismiss")} className="rounded px-2 py-0.5 text-xs hover:bg-white/15">
              ✕
            </button>
          </div>
        </div>
      ) : null}

      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur dark:border-[#2f3670] dark:bg-[#1b2048]/95">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-6">
            <Link to="/"><BrandLogo /></Link>
            <nav className="hidden items-center gap-4 text-sm font-semibold sm:flex">
              <NavLink to="/services" className={({ isActive }) => (isActive ? "text-blue dark:text-[#8da0ff]" : "text-navy hover:text-blue dark:text-sky")}>
                {t("nav.services")}
              </NavLink>
              <NavLink to="/verify" className={({ isActive }) => (isActive ? "text-blue dark:text-[#8da0ff]" : "text-navy hover:text-blue dark:text-sky")}>
                {t("nav.verify")}
              </NavLink>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LanguageToggle />
            {user ? (
              <Link to={getRoleHome(user.role)} className="btn-primary btn-sm">
                {t("app.goToDashboard")}
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary btn-sm">{t("buttons.login")}</Link>
                <Link to="/register" className="btn-primary btn-sm">{t("buttons.register")}</Link>
              </>
            )}
          </div>

          <nav className="flex w-full items-center gap-4 border-t border-line pt-2 text-sm font-semibold dark:border-[#2f3670] sm:hidden">
            <NavLink to="/services" className={({ isActive }) => (isActive ? "text-blue dark:text-[#8da0ff]" : "text-navy hover:text-blue dark:text-sky")}>
              {t("nav.services")}
            </NavLink>
            <NavLink to="/verify" className={({ isActive }) => (isActive ? "text-blue dark:text-[#8da0ff]" : "text-navy hover:text-blue dark:text-sky")}>
              {t("nav.verify")}
            </NavLink>
          </nav>
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {children}
      </main>

      <footer className="border-t border-line bg-white py-5 text-xs text-muted dark:border-[#2f3670] dark:bg-[#1b2048]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4">
          <p>{t("app.allRightsReserved")}</p>
          <div className="flex flex-wrap items-center gap-4">
            {settings && settings.supportEmail ? (
              <a href={"mailto:" + settings.supportEmail} className="link ltr-value">{settings.supportEmail}</a>
            ) : null}
            {settings && settings.supportPhone ? (
              <a href={"tel:" + settings.supportPhone} className="link ltr-value">{settings.supportPhone}</a>
            ) : null}
          </div>
        </div>
      </footer>
      <DevRoleBar />
    </div>
  );
}

export default PublicLayout;
