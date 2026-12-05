// Deliveries.jsx: admin deliveries queue (/admin/deliveries) with filters, detail panel and agent assignment.
// Clicking a row opens DeliveryPanel, where admins can assign or reassign an active agent.
import { useEffect, useState } from "react";
import { getAdminDeliveries } from "../../api/adminDeliveries";
import { getStaff } from "../../api/adminPeople";
import { getGovernorates } from "../../api/reference";
import EmptyState from "../../components/EmptyState";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import Pagination from "../../components/Pagination";
import Spinner from "../../components/Spinner";
import StatusBadge from "../../components/StatusBadge";
import { useLanguage } from "../../context/LanguageContext";
import { formatDateTime } from "../../utils/format";
import AssignModal from "./deliveries/AssignModal";
import DeliveryPanel from "./deliveries/DeliveryPanel";

const statuses = ["PENDING_ASSIGNMENT", "ASSIGNED", "OUT_FOR_DELIVERY", "DELIVERED", "FAILED_ATTEMPT"];
const emptyFilters = { statuses: [], governorate: "", agentId: "", unassigned: false, sort: "-createdAt" };

export default function Deliveries() {
  const { language, t, localize } = useLanguage();
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [deliveries, setDeliveries] = useState([]);
  const [meta, setMeta] = useState(null);
  const [agents, setAgents] = useState([]);
  const [governorates, setGovernorates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState("");
  const [openId, setOpenId] = useState("");
  const [assigning, setAssigning] = useState(null);

  async function loadDeliveries() {
    setIsLoading(true);
    setErrorCode("");
    const params = { page: page, pageSize: 20, sort: filters.sort };
    if (filters.statuses.length > 0) params.status = filters.statuses.join(",");
    if (filters.governorate) params.governorate = filters.governorate;
    if (filters.agentId) params.agentId = filters.agentId;
    if (filters.unassigned) params.unassigned = "true";
    try {
      const result = await getAdminDeliveries(params);
      setDeliveries(result.data || []);
      setMeta(result.meta || null);
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    getStaff({ role: "AGENT", isActive: true, pageSize: 100 }).then((res) => setAgents(res.data || [])).catch(() => {});
    getGovernorates().then((res) => setGovernorates(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadDeliveries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, page]);

  function handleToggleStatus(status) {
    const next = filters.statuses.includes(status)
      ? filters.statuses.filter((item) => item !== status)
      : [...filters.statuses, status];
    setFilters({ ...filters, statuses: next });
    setPage(1);
  }

  function updateFilter(patch) {
    setFilters({ ...filters, ...patch });
    setPage(1);
  }

  function getGovName(code) {
    const found = governorates.find((item) => item.code === code);
    return found ? localize(found.name) : code || "";
  }

  const hasFilters = filters.statuses.length > 0 || filters.governorate || filters.agentId || filters.unassigned;

  return (
    <div>
      <PageHeader title={t("adminDeliveries.title")} subtitle={t("adminDeliveries.subtitle")} />

      <section className="card mb-4 space-y-3" aria-label={t("adminDeliveries.filters.title")}>
        <div className="flex flex-wrap gap-3">
          {statuses.map((status) => (
            <label key={status} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={filters.statuses.includes(status)} onChange={() => handleToggleStatus(status)} />
              {t("status." + status)}
            </label>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-4">
          <div>
            <label htmlFor="del-gov" className="label">{t("adminDeliveries.filters.governorate")}</label>
            <select id="del-gov" className="select" value={filters.governorate} onChange={(event) => updateFilter({ governorate: event.target.value })}>
              <option value="">{t("adminDeliveries.filters.all")}</option>
              {governorates.map((gov) => <option key={gov.code} value={gov.code}>{localize(gov.name)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="del-agent" className="label">{t("adminDeliveries.filters.agent")}</label>
            <select id="del-agent" className="select" value={filters.agentId} onChange={(event) => updateFilter({ agentId: event.target.value })}>
              <option value="">{t("adminDeliveries.filters.all")}</option>
              {agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.fullName}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="del-sort" className="label">{t("adminDeliveries.filters.sort")}</label>
            <select id="del-sort" className="select" value={filters.sort} onChange={(event) => updateFilter({ sort: event.target.value })}>
              <option value="-createdAt">{t("adminDeliveries.filters.newest")}</option>
              <option value="createdAt">{t("adminDeliveries.filters.oldest")}</option>
            </select>
          </div>
          <label className="flex items-end gap-2 pb-2 text-sm font-semibold">
            <input type="checkbox" checked={filters.unassigned} onChange={(event) => updateFilter({ unassigned: event.target.checked })} />
            {t("adminDeliveries.filters.unassigned")}
          </label>
        </div>
        {hasFilters ? (
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => {
              setFilters(emptyFilters);
              setPage(1);
            }}
          >
            {t("adminDeliveries.filters.clear")}
          </button>
        ) : null}
      </section>

      {isLoading ? <Spinner /> : null}
      {errorCode ? <ErrorMessage code={errorCode} onRetry={loadDeliveries} /> : null}
      {!isLoading && !errorCode && deliveries.length === 0 ? <EmptyState title={t("adminDeliveries.empty.title")} text={t("adminDeliveries.empty.text")} /> : null}

      {deliveries.length > 0 ? (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead>
              <tr>
                <th>{t("adminDeliveries.columns.application")}</th>
                <th>{t("adminDeliveries.columns.service")}</th>
                <th>{t("adminDeliveries.columns.recipient")}</th>
                <th>{t("adminDeliveries.columns.location")}</th>
                <th>{t("adminDeliveries.columns.status")}</th>
                <th>{t("adminDeliveries.columns.agent")}</th>
                <th>{t("adminDeliveries.columns.attempts")}</th>
                <th>{t("adminDeliveries.columns.lastFailure")}</th>
                <th>{t("adminDeliveries.columns.assignedAt")}</th>
              </tr>
            </thead>
            <tbody>
              {deliveries.map((item) => {
                const addr = item.address || item.deliveryAddress || {};
                return (
                  <tr key={item.id} className="cursor-pointer" onClick={() => setOpenId(item.id)}>
                    <td dir="ltr" className="text-start font-semibold text-blue">{item.applicationNumber}</td>
                    <td>{localize(item.service ? item.service.name : item.serviceName)}</td>
                    <td>{item.recipientName}</td>
                    <td>{getGovName(addr.governorate)} · {addr.city}</td>
                    <td><StatusBadge kind="delivery" value={item.status} /></td>
                    <td>{item.agent ? item.agent.fullName : <span className="text-muted">{t("adminDeliveries.unassigned")}</span>}</td>
                    <td>{item.attempts}</td>
                    <td className="text-xs">{item.lastFailure ? t("adminDeliveries.reasons." + item.lastFailure.reasonCode) : "—"}</td>
                    <td>{item.assignedAt ? formatDateTime(item.assignedAt, language) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
      <Pagination meta={meta} onPageChange={setPage} />

      <DeliveryPanel deliveryId={openId} governorates={governorates} onClose={() => setOpenId("")} onAssign={(item) => setAssigning(item)} />
      <AssignModal key={assigning ? assigning.id : "none"} delivery={assigning} agents={agents} onClose={() => setAssigning(null)} onAssigned={() => { setAssigning(null); setOpenId(""); loadDeliveries(); }} />
    </div>
  );
}
