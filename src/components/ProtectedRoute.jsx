// ProtectedRoute.jsx: guards private routes so only logged-in users with the right role can enter.
// Also forces users with mustChangePassword=true to /change-password before opening anything else.
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import RoleLayout from "../layouts/RoleLayout";
import Forbidden from "../pages/Forbidden";
import Spinner from "./Spinner";

export default function ProtectedRoute({ role, children }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!user) {
    const from = location.pathname + location.search;
    return <Navigate to={"/login?from=" + encodeURIComponent(from)} replace />;
  }

  if (user.mustChangePassword && location.pathname !== "/change-password") {
    return <Navigate to="/change-password" replace />;
  }

  if (role && user.role !== role) {
    return (
      <RoleLayout>
        <Forbidden />
      </RoleLayout>
    );
  }

  return children;
}
