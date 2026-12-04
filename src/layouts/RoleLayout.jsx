// RoleLayout.jsx: picks AdminLayout, AgentLayout or CitizenLayout based on the logged-in user's role.
// Used by shared pages (/profile, /change-password, /notifications) and Forbidden/NotFound pages.
import { useAuth } from "../context/AuthContext";
import AdminLayout from "./AdminLayout";
import AgentLayout from "./AgentLayout";
import CitizenLayout from "./CitizenLayout";

export default function RoleLayout({ children }) {
  const { user } = useAuth();
  if (user && user.role === "ADMIN") return <AdminLayout>{children}</AdminLayout>;
  if (user && user.role === "AGENT") return <AgentLayout>{children}</AgentLayout>;
  return <CitizenLayout>{children}</CitizenLayout>;
}
