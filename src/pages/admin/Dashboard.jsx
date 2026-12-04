// Dashboard.jsx: admin overview dashboard (/admin) with status counts, delivery bars and review speed.
// Refreshes automatically every 60 seconds.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAdminStats } from "../../api/adminStats";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import Spinner from "../../components/Spinner";
import { useLanguage } from "../../context/LanguageContext";

const appStatuses = ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];
const deliveryStatuses = ["PENDING_ASSIGNMENT", "ASSIGNED", "OUT_FOR_DELIVERY", "DELIVERED", "FAILED_ATTEMPT"];
const statusIcons = {
  SUBMITTED: "inbox", UNDER_REVIEW: "fact_check", APPROVED: "check_circle",
  REJECTED: "cancel", OUT_FOR_DELIVERY: "local_shipping", DELIVERED: "inventory_2", CANCELLED: "block",
};

function StatCard({ to, icon, label, value, isWarning }) {
  const iconBox = isWarning
    ? "bg-red-100 text-danger dark:bg-[#4a1f24] dark:text-[#ff8a80]"
    : "bg-beige text-terracotta-dark dark:bg-[#232963] dark:text-[#8da0ff]";

  return (
    <Link to={to} className="card flex items-center gap-3 transition-shadow hover:shadow-md">
      <span className={"flex h-11 w-11 shrink-0 items-center justify-center rounded-xl " + iconBox}>
        <span className="material-icons" aria-hidden="true">{icon}</span>
      </span>
      <span>
        <span className="block text-3xl font-bold leading-none">{value}</span>
        <span className="text-sm text-muted">{label}</span>
      </span>
    </Link>
  );
}

export default function Dashboard() {
  const { t } = useLanguage();
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState("");

  async function loadStats(showSpinner) {
    if (showSpinner) setIsLoading(true);
    setErrorCode("");
    try {
      const result = await getAdminStats();
      setStats(result.data);
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    loadStats(true);
    const timerId = setInterval(() => loadStats(false), 60000);
    return () => clearInterval(timerId);
  }, []);

  if (isLoading) return <Spinner />;
  if (errorCode) return <ErrorMessage code={errorCode} onRetry={() => loadStats(true)} />;

  const hours = stats.averageDecisionHours30d;
  const maxDelivery = Math.max(1, ...deliveryStatuses.map((key) => stats.deliveriesByStatus[key] || 0));

  return (
    <div>
      <PageHeader title={t("adminDashboard.title")} subtitle={t("adminDashboard.subtitle")} />

      <section aria-labelledby="apps-title" className="mb-6">
        <h2 id="apps-title" className="mb-3 text-lg font-bold">{t("adminDashboard.applications")}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {appStatuses.map((status) => (
            <StatCard key={status} to="/admin/applications" icon={statusIcons[status]} label={t("status." + status)} value={stats.applicationsByStatus[status] || 0} />
          ))}
          <StatCard to="/admin/applications" icon="schedule" label={t("adminDashboard.overdue")} value={stats.overdueApplications || 0} isWarning={(stats.overdueApplications || 0) > 0} />
          <StatCard to="/admin/deliveries" icon="assignment_late" label={t("adminDashboard.unassigned")} value={stats.unassignedDeliveries || 0} isWarning={(stats.unassignedDeliveries || 0) > 0} />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card" aria-labelledby="deliveries-title">
          <h2 id="deliveries-title" className="mb-3 text-lg font-bold">{t("adminDashboard.deliveries")}</h2>
          <ul className="space-y-3">
            {deliveryStatuses.map((status) => {
              const count = stats.deliveriesByStatus[status] || 0;
              const widthPercent = Math.round((count / maxDelivery) * 100);
              return (
                <li key={status} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>{t("status." + status)}</span>
                    <span className="font-bold">{count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-line dark:bg-[#2f3670]">
                    <div className="h-full rounded-full bg-blue" style={{ width: widthPercent + "%" }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card" aria-labelledby="speed-title">
          <h2 id="speed-title" className="mb-3 text-lg font-bold">{t("adminDashboard.speedTitle")}</h2>
          <p className="text-4xl font-bold">
            {hours === null || hours === undefined ? t("adminDashboard.notEnoughData") : t("adminDashboard.hours").replace("{value}", hours.toFixed(1))}
          </p>
          <p className="mt-1 text-sm text-muted">{t("adminDashboard.speedText")}</p>
        </section>
      </div>
    </div>
  );
}
