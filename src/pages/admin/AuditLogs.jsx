// AuditLogs.jsx: read-only table of system audit logs (/admin/audit-logs) with expandable metadata rows.
// Uses AuditFilters for filtering by action, entity, actor and date range.
import { Fragment, useEffect, useState } from "react";
import { getAuditLogs } from "../../api/auditLogs";
import EmptyState from "../../components/EmptyState";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import Pagination from "../../components/Pagination";
import Spinner from "../../components/Spinner";
import { useLanguage } from "../../context/LanguageContext";
import { formatDateTime } from "../../utils/format";
import AuditFilters from "./auditLogs/AuditFilters";

const emptyFilters = { actions: [], entityType: "", entityId: "", actorId: "", fromDate: "", toDate: "" };

export default function AuditLogs() {
  const { language, t } = useLanguage();
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState("");
  const [openLogId, setOpenLogId] = useState("");

  const isRangeInvalid = Boolean(filters.fromDate && filters.toDate && filters.fromDate > filters.toDate);

  async function loadLogs() {
    if (isRangeInvalid) return;
    setIsLoading(true);
    setErrorCode("");
    const params = { page: page, pageSize: 20 };
    if (filters.actions.length > 0) params.action = filters.actions.join(",");
    if (filters.entityType) params.entityType = filters.entityType;
    if (filters.entityId.trim()) params.entityId = filters.entityId.trim();
    if (filters.actorId.trim()) params.actorId = filters.actorId.trim();
    if (filters.fromDate) params.from = new Date(filters.fromDate + "T00:00:00").toISOString();
    if (filters.toDate) params.to = new Date(filters.toDate + "T23:59:59.999").toISOString();
    try {
      const result = await getAuditLogs(params);
      setLogs(result.data || []);
      setMeta(result.meta || null);
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    loadLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, page]);

  function getLabel(prefix, value) {
    const key = prefix + value;
    return t(key) !== key ? t(key) : value;
  }

  return (
    <div>
      <PageHeader title={t("auditLogs.title")} subtitle={t("auditLogs.subtitle")} />
      <AuditFilters
        filters={filters}
        onChange={(patch) => { setFilters({ ...filters, ...patch }); setPage(1); }}
        onReset={() => { setFilters(emptyFilters); setPage(1); }}
      />

      {isLoading && !isRangeInvalid ? <Spinner /> : null}
      {errorCode ? <ErrorMessage code={errorCode} onRetry={loadLogs} /> : null}
      {!isLoading && !errorCode && logs.length === 0 ? <EmptyState title={t("auditLogs.emptyTitle")} text={t("auditLogs.emptyText")} /> : null}

      {logs.length > 0 ? (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead>
              <tr>
                <th>{t("auditLogs.columns.time")}</th><th>{t("auditLogs.columns.actor")}</th><th>{t("auditLogs.columns.action")}</th>
                <th>{t("auditLogs.columns.entityType")}</th><th>{t("auditLogs.columns.entityId")}</th><th><span className="sr-only">{t("auditLogs.columns.details")}</span></th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => {
                const isOpen = openLogId === log.id;
                const entries = Object.entries(log.metadata || log.details || {});
                return (
                  <Fragment key={log.id}>
                    <tr>
                      <td className="whitespace-nowrap">{formatDateTime(log.createdAt, language)}</td>
                      <td>{log.actor ? log.actor.fullName + " (" + t("roles." + log.actor.role) + ")" : t("auditLogs.system")}</td>
                      <td className="font-semibold">{getLabel("auditLogs.actions.", log.action)}</td>
                      <td>{getLabel("auditLogs.entityTypes.", log.entityType)}</td>
                      <td dir="ltr" className="max-w-[12rem] truncate text-start font-mono text-xs">{log.entityId}</td>
                      <td>
                        <button type="button" className="btn-secondary btn-sm" aria-expanded={isOpen} disabled={entries.length === 0} onClick={() => setOpenLogId(isOpen ? "" : log.id)}>
                          {isOpen ? t("auditLogs.columns.hide") : t("auditLogs.columns.details")}
                        </button>
                      </td>
                    </tr>
                    {isOpen ? (
                      <tr>
                        <td colSpan={6} className="bg-page dark:bg-[#232963]">
                          <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                            {entries.map(([key, value]) => (
                              <div key={key} className="flex gap-2">
                                <dt className="font-mono text-muted" dir="ltr">{key}:</dt>
                                <dd dir="ltr" className="text-start">{String(value)}</dd>
                              </div>
                            ))}
                          </dl>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
      <Pagination meta={meta} onPageChange={setPage} />
    </div>
  );
}
