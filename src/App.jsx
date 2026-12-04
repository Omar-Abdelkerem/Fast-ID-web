// App.jsx: every route in the app in one plain list. No auto-registration or magic loading.
// Uses PublicLayout, CitizenLayout, AdminLayout, AgentLayout, RoleLayout and ProtectedRoute.
import { Outlet, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminLayout from "./layouts/AdminLayout";
import AgentLayout from "./layouts/AgentLayout";
import CitizenLayout from "./layouts/CitizenLayout";
import PublicLayout from "./layouts/PublicLayout";
import RoleLayout from "./layouts/RoleLayout";
import Forbidden from "./pages/Forbidden";
import NotFound from "./pages/NotFound";
import ForgotPassword from "./pages/public/ForgotPassword";
import Landing from "./pages/public/Landing";
import Login from "./pages/public/Login";
import Register from "./pages/public/Register";
import ResetPassword from "./pages/public/ResetPassword";
import ServiceDetail from "./pages/public/ServiceDetail";
import Services from "./pages/public/Services";
import Verify from "./pages/public/Verify";
import VerifyResult from "./pages/public/VerifyResult";
import ApplicationDetail from "./pages/citizen/ApplicationDetail";
import Applications from "./pages/citizen/Applications";
import Apply from "./pages/citizen/Apply";
import Credentials from "./pages/citizen/Credentials";
import AuditLogs from "./pages/admin/AuditLogs";
import Citizens from "./pages/admin/Citizens";
import Dashboard from "./pages/admin/Dashboard";
import Deliveries from "./pages/admin/Deliveries";
import ReviewDetail from "./pages/admin/ReviewDetail";
import ReviewQueue from "./pages/admin/ReviewQueue";
import ServiceEditor from "./pages/admin/ServiceEditor";
import ServicesList from "./pages/admin/ServicesList";
import Settings from "./pages/admin/Settings";
import Staff from "./pages/admin/Staff";
import DeliveryDetail from "./pages/agent/DeliveryDetail";
import MyDeliveries from "./pages/agent/MyDeliveries";
import ChangePassword from "./pages/shared/ChangePassword";
import Notifications from "./pages/shared/Notifications";
import Profile from "./pages/shared/Profile";

function PublicShell() {
  return <PublicLayout><Outlet /></PublicLayout>;
}
function CitizenShell() {
  return <ProtectedRoute role="CITIZEN"><CitizenLayout><Outlet /></CitizenLayout></ProtectedRoute>;
}
function AdminShell() {
  return <ProtectedRoute role="ADMIN"><AdminLayout><Outlet /></AdminLayout></ProtectedRoute>;
}
function AgentShell() {
  return <ProtectedRoute role="AGENT"><AgentLayout><Outlet /></AgentLayout></ProtectedRoute>;
}
function SharedShell() {
  return <ProtectedRoute><RoleLayout><Outlet /></RoleLayout></ProtectedRoute>;
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicShell />}>
        <Route path="/" element={<Landing />} />
        <Route path="/services" element={<Services />} />
        <Route path="/services/:serviceId" element={<ServiceDetail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify" element={<Verify />} />
        <Route path="/verify/:qrToken" element={<VerifyResult />} />
      </Route>

      <Route element={<CitizenShell />}>
        <Route path="/applications" element={<Applications />} />
        <Route path="/applications/:applicationId" element={<ApplicationDetail />} />
        <Route path="/apply/:serviceId" element={<Apply />} />
        <Route path="/credentials" element={<Credentials />} />
      </Route>

      <Route element={<AdminShell />}>
        <Route path="/admin" element={<Dashboard />} />
        <Route path="/admin/applications" element={<ReviewQueue />} />
        <Route path="/admin/applications/:applicationId" element={<ReviewDetail />} />
        <Route path="/admin/services" element={<ServicesList />} />
        <Route path="/admin/services/new" element={<ServiceEditor />} />
        <Route path="/admin/services/:serviceId" element={<ServiceEditor />} />
        <Route path="/admin/deliveries" element={<Deliveries />} />
        <Route path="/admin/staff" element={<Staff />} />
        <Route path="/admin/citizens" element={<Citizens />} />
        <Route path="/admin/audit-logs" element={<AuditLogs />} />
        <Route path="/admin/settings" element={<Settings />} />
      </Route>

      <Route element={<AgentShell />}>
        <Route path="/agent/deliveries" element={<MyDeliveries />} />
        <Route path="/agent/deliveries/:deliveryId" element={<DeliveryDetail />} />
      </Route>

      <Route element={<SharedShell />}>
        <Route path="/profile" element={<Profile />} />
        <Route path="/change-password" element={<ChangePassword />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/forbidden" element={<Forbidden />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
