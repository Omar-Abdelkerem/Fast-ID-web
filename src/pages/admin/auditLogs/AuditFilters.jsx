// AuditFilters.jsx: filter bar for the admin audit logs page (actions, entity type/ID, actor ID, date range).
// Used only by src/pages/admin/AuditLogs.jsx.
import { useLanguage } from "../../../context/LanguageContext";

const actions = [
  "APPLICATION_SUBMITTED", "APPLICATION_REVIEW_STARTED", "APPLICATION_APPROVED", "APPLICATION_REJECTED", "APPLICATION_CANCELLED",
  "CREDENTIAL_ISSUED", "CREDENTIAL_REVOKED", "DELIVERY_CREATED", "DELIVERY_ASSIGNED", "DELIVERY_OUT_FOR_DELIVERY", "DELIVERY_FAILED",
  "DELIVERY_COMPLETED", "SERVICE_CREATED", "SERVICE_UPDATED", "SERVICE_PUBLISHED", "SERVICE_UNPUBLISHED", "SERVICE_DELETED",
  "STAFF_CREATED", "STAFF_UPDATED", "CITIZEN_DEACTIVATED", "CITIZEN_REACTIVATED", "PAYMENT_MARKED_PAID_MOCK", "PASSWORD_RESET_COMPLETED", "SETTINGS_UPDATED",
];
const entityTypes = ["APPLICATION", "SERVICE", "CREDENTIAL", "DELIVERY", "USER", "SETTINGS"];

export default function AuditFilters({ filters, onChange, onReset }) {
  const { t } = useLanguage();

  function handleToggleAction(action) {
    const next = filters.actions.includes(action)
      ? filters.actions.filter((item) => item !== action)
      : [...filters.actions, action];
    onChange({ actions: next });
  }

  function actionLabel(action) {
    const key = "auditLogs.actions." + action;
    return t(key) !== key ? t(key) : action;
  }

  const isRangeInvalid = Boolean(filters.fromDate && filters.toDate && filters.fromDate > filters.toDate);
  const hasFilters = filters.actions.length > 0 || filters.entityType || filters.entityId || filters.actorId || filters.fromDate || filters.toDate;

  return (
    <section className="card mb-4 space-y-3" aria-label={t("auditLogs.filters.title")}>
      <details>
        <summary className="cursor-pointer text-sm font-semibold">
          {t("auditLogs.filters.action")} {filters.actions.length > 0 ? "(" + filters.actions.length + ")" : ""}
        </summary>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {actions.map((action) => (
            <label key={action} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={filters.actions.includes(action)} onChange={() => handleToggleAction(action)} />
              {actionLabel(action)}
            </label>
          ))}
        </div>
      </details>

      <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-5">
        <div>
          <label htmlFor="log-type" className="label">{t("auditLogs.filters.entityType")}</label>
          <select id="log-type" className="select" value={filters.entityType} onChange={(e) => onChange({ entityType: e.target.value })}>
            <option value="">{t("auditLogs.filters.all")}</option>
            {entityTypes.map((type) => <option key={type} value={type}>{t("auditLogs.entityTypes." + type)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="log-entity" className="label">{t("auditLogs.filters.entityId")}</label>
          <input id="log-entity" dir="ltr" className="input text-start" value={filters.entityId} onChange={(e) => onChange({ entityId: e.target.value })} />
        </div>
        <div>
          <label htmlFor="log-actor" className="label">{t("auditLogs.filters.actorId")}</label>
          <input id="log-actor" dir="ltr" className="input text-start" value={filters.actorId} onChange={(e) => onChange({ actorId: e.target.value })} />
        </div>
        <div>
          <label htmlFor="log-from" className="label">{t("auditLogs.filters.from")}</label>
          <input id="log-from" type="date" className="input" value={filters.fromDate} onChange={(e) => onChange({ fromDate: e.target.value })} />
        </div>
        <div>
          <label htmlFor="log-to" className="label">{t("auditLogs.filters.to")}</label>
          <input id="log-to" type="date" className="input" value={filters.toDate} onChange={(e) => onChange({ toDate: e.target.value })} />
        </div>
      </div>

      {isRangeInvalid ? <p role="alert" className="field-error">{t("auditLogs.filters.rangeInvalid")}</p> : null}
      {hasFilters ? <button type="button" className="btn-secondary btn-sm" onClick={onReset}>{t("auditLogs.filters.reset")}</button> : null}
    </section>
  );
}
