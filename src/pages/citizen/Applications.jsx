// Applications.jsx: lists the citizen's applications (/applications) with status checkboxes,
// service filter, sort selector and pagination. Clicking a DRAFT opens the Apply wizard.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getApplications } from "../../api/applications";
import { getServices } from "../../api/services";
import EmptyState from "../../components/EmptyState";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import Pagination from "../../components/Pagination";
import Spinner from "../../components/Spinner";
import StatusBadge from "../../components/StatusBadge";
import { useLanguage } from "../../context/LanguageContext";
import { formatDate } from "../../utils/format";

const statuses = ["DRAFT", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];
const sorts = ["-createdAt", "createdAt", "-updatedAt", "updatedAt"];

export default function Applications() {
  const { language, t, localize } = useLanguage();
  const [applications, setApplications] = useState([]);
  const [services, setServices] = useState([]);
  const [meta, setMeta] = useState(null);
  const [selectedStatuses, setSelectedStatuses] = useState([]);
  const [serviceId, setServiceId] = useState("");
  const [sort, setSort] = useState("-createdAt");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState("");

  async function loadApplications() {
    setIsLoading(true);
    setErrorCode("");
    const params = { page: page, pageSize: 20, sort: sort };
    if (selectedStatuses.length > 0) params.status = selectedStatuses.join(",");
    if (serviceId) params.serviceId = serviceId;
    try {
      const result = await getApplications(params);
      setApplications(result.data || []);
      setMeta(result.meta || null);
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    getServices().then((res) => setServices(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadApplications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, sort, serviceId, selectedStatuses]);

  function handleToggleStatus(status) {
    setPage(1);
    if (selectedStatuses.includes(status)) {
      setSelectedStatuses(selectedStatuses.filter((item) => item !== status));
    } else {
      setSelectedStatuses([...selectedStatuses, status]);
    }
  }

  function handleResetFilters() {
    setSelectedStatuses([]);
    setServiceId("");
    setSort("-createdAt");
    setPage(1);
  }

  const hasFilters = selectedStatuses.length > 0 || Boolean(serviceId);

  return (
    <div>
      <PageHeader
        title={t("applications.list.title")}
        subtitle={t("applications.list.subtitle")}
        actions={<Link to="/services" className="btn-primary">{t("applications.list.newApplication")}</Link>}
      />

      <section className="card mb-4 space-y-3" aria-label={t("applications.filters.title")}>
        <fieldset>
          <legend className="label">{t("applications.filters.status")}</legend>
          <div className="flex flex-wrap gap-3">
            {statuses.map((status) => (
              <label key={status} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={selectedStatuses.includes(status)} onChange={() => handleToggleStatus(status)} />
                {t("status." + status)}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="filter-service" className="label">{t("applications.filters.service")}</label>
            <select id="filter-service" className="select" value={serviceId} onChange={(event) => { setServiceId(event.target.value); setPage(1); }}>
              <option value="">{t("applications.filters.all")}</option>
              {services.map((service) => <option key={service.id} value={service.id}>{localize(service.name)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="filter-sort" className="label">{t("applications.filters.sort")}</label>
            <select id="filter-sort" className="select" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>
              {sorts.map((value) => <option key={value} value={value}>{t("applications.sorts." + value)}</option>)}
            </select>
          </div>
          {hasFilters ? (
            <div className="flex items-end">
              <button type="button" className="btn-secondary btn-sm" onClick={handleResetFilters}>{t("applications.filters.reset")}</button>
            </div>
          ) : null}
        </div>
      </section>

      {isLoading ? <Spinner /> : null}
      {errorCode ? <ErrorMessage code={errorCode} onRetry={loadApplications} /> : null}
      {!isLoading && !errorCode && applications.length === 0 ? (
        <EmptyState title={t("applications.list.emptyTitle")} text={hasFilters ? t("applications.list.emptyFiltered") : t("applications.list.emptyText")} action={<Link to="/services" className="btn-primary">{t("applications.list.browseServices")}</Link>} />
      ) : null}

      <ul className="space-y-3">
        {applications.map((application) => (
          <li key={application.id}>
            <Link to={application.status === "DRAFT" ? "/apply/" + application.service.id : "/applications/" + application.id} className="card block transition-shadow hover:shadow-md">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-bold">{localize(application.service.name)}</p>
                  <p dir="ltr" className="text-start text-xs text-muted">{application.applicationNumber}</p>
                </div>
                <StatusBadge kind="application" value={application.status} />
              </div>
              <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                {application.submittedAt ? (
                  <div className="flex gap-1">
                    <dt className="text-muted">{t("applications.fields.submittedAt")}:</dt>
                    <dd>{formatDate(application.submittedAt, language)}</dd>
                  </div>
                ) : null}
                {application.dueAt ? (
                  <div className="flex items-center gap-1">
                    <dt className="text-muted">{t("applications.fields.dueAt")}:</dt>
                    <dd>{formatDate(application.dueAt, language)}</dd>
                    {application.isOverdue ? (
                      <span className="badge bg-red-100 text-danger dark:bg-[#4a1f24] dark:text-[#ff8a80]">
                        {t("applications.overdue")}
                      </span>
                    ) : null}
                  </div>
                ) : null}
                <div className="flex gap-1">
                  <dt className="text-muted">{t("applications.fields.payment")}:</dt>
                  <dd><StatusBadge kind="payment" value={application.payment.status} /></dd>
                </div>
              </dl>
              {application.status === "DRAFT" ? <p className="mt-2 text-sm font-semibold text-blue dark:text-[#8da0ff]">{t("applications.list.continue")}</p> : null}
            </Link>
          </li>
        ))}
      </ul>
      <Pagination meta={meta} onPageChange={setPage} />
    </div>
  );
}
