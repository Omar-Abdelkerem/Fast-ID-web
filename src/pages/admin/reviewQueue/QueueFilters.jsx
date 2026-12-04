// QueueFilters.jsx: filter bar for the admin review queue (statuses, search, service, governorate, dates, sort, overdue).
// Used only by src/pages/admin/ReviewQueue.jsx.
import { useState } from "react";
import { useLanguage } from "../../../context/LanguageContext";

const statuses = ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];
const sorts = ["-submittedAt", "submittedAt", "dueAt", "-dueAt"];

export default function QueueFilters({ filters, services, governorates, onChange, onReset }) {
  const { t, localize } = useLanguage();
  const [searchInput, setSearchInput] = useState(filters.q);
  const [searchError, setSearchError] = useState("");

  function handleToggleStatus(status) {
    const next = filters.statuses.includes(status)
      ? filters.statuses.filter((item) => item !== status)
      : [...filters.statuses, status];
    onChange({ statuses: next });
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    const clean = searchInput.trim();
    if (clean && (clean.length < 3 || clean.length > 100)) {
      setSearchError(t("adminReview.filters.searchHint"));
      return;
    }
    setSearchError("");
    onChange({ q: clean });
  }

  const isRangeInvalid = Boolean(filters.fromDate && filters.toDate && filters.fromDate > filters.toDate);
  const hasFilters = filters.statuses.length > 0 || filters.serviceId || filters.governorate || filters.overdue || filters.q || filters.fromDate || filters.toDate;

  return (
    <section className="card mb-4 space-y-3" aria-label={t("adminReview.filters.title")}>
      <fieldset>
        <legend className="label">{t("adminReview.filters.status")}</legend>
        <div className="flex flex-wrap gap-3">
          {statuses.map((status) => (
            <label key={status} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={filters.statuses.includes(status)} onChange={() => handleToggleStatus(status)} />
              {t("status." + status)}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-4">
        <form onSubmit={handleSearchSubmit} className="lg:col-span-2">
          <label htmlFor="queue-q" className="label">{t("adminReview.filters.search")}</label>
          <div className="flex gap-2">
            <input id="queue-q" className="input" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
            <button type="submit" className="btn-secondary shrink-0">{t("adminReview.filters.searchButton")}</button>
          </div>
          {searchError ? <p className="field-error" role="alert">{searchError}</p> : <p className="mt-1 text-xs text-muted">{t("adminReview.filters.searchHint")}</p>}
        </form>
        <div>
          <label htmlFor="queue-service" className="label">{t("adminReview.filters.service")}</label>
          <select id="queue-service" className="select" value={filters.serviceId} onChange={(event) => onChange({ serviceId: event.target.value })}>
            <option value="">{t("adminReview.filters.all")}</option>
            {services.map((service) => <option key={service.id} value={service.id}>{localize(service.draft.name)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="queue-gov" className="label">{t("adminReview.filters.governorate")}</label>
          <select id="queue-gov" className="select" value={filters.governorate} onChange={(event) => onChange({ governorate: event.target.value })}>
            <option value="">{t("adminReview.filters.all")}</option>
            {governorates.map((gov) => <option key={gov.code} value={gov.code}>{localize(gov.name)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="queue-from" className="label">{t("adminReview.filters.from")}</label>
          <input id="queue-from" type="date" className="input" value={filters.fromDate} onChange={(event) => onChange({ fromDate: event.target.value })} />
        </div>
        <div>
          <label htmlFor="queue-to" className="label">{t("adminReview.filters.to")}</label>
          <input id="queue-to" type="date" className="input" value={filters.toDate} onChange={(event) => onChange({ toDate: event.target.value })} />
        </div>
        <div>
          <label htmlFor="queue-sort" className="label">{t("adminReview.filters.sort")}</label>
          <select id="queue-sort" className="select" value={filters.sort} onChange={(event) => onChange({ sort: event.target.value })}>
            {sorts.map((value) => <option key={value} value={value}>{t("adminReview.sorts." + value)}</option>)}
          </select>
        </div>
        <label className="flex items-end gap-2 pb-2 text-sm font-semibold">
          <input type="checkbox" checked={filters.overdue} onChange={(event) => onChange({ overdue: event.target.checked })} />
          {t("adminReview.filters.overdue")}
        </label>
      </div>

      {isRangeInvalid ? <p role="alert" className="field-error">{t("adminReview.filters.rangeInvalid")}</p> : null}
      {hasFilters ? (
        <button type="button" className="btn-secondary btn-sm" onClick={() => { setSearchInput(""); setSearchError(""); onReset(); }}>
          {t("adminReview.filters.reset")}
        </button>
      ) : null}
    </section>
  );
}
