// DevRoleBar.jsx: small footer bar shown ONLY in mock or demo mode to switch roles quickly.
// Used by PublicLayout, CitizenLayout, AdminLayout and AgentLayout.
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { getRoleHome } from "../utils/roles";
import { setMockRole, useMocks } from "./store";

const roles = ["CITIZEN", "ADMIN", "AGENT"];

export default function DevRoleBar() {
  const { user, refreshUser } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  if (!useMocks) return null;

  async function handleSelectRole(role) {
    setMockRole(role);
    await refreshUser();
    navigate(role ? getRoleHome(role) : "/login");
  }

  return (
    <div className="border-t border-line bg-sky/50 px-4 py-2 text-xs dark:border-[#2f3670] dark:bg-[#151a3d]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-navy dark:text-sky">
          {t("app.devMode")} · {t("app.mockRole")}: {user ? t("roles." + user.role) : "Guest"}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {roles.map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => handleSelectRole(role)}
              className={user && user.role === role ? "btn-primary btn-sm" : "btn-secondary btn-sm"}
            >
              {t("roles." + role)}
            </button>
          ))}
          <button type="button" onClick={() => handleSelectRole(null)} className="btn-secondary btn-sm">
            {t("logout")}
          </button>
        </div>
      </div>
    </div>
  );
}
