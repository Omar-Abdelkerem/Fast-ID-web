// ReviewQueue.jsx: admin review queue (/admin/applications) with filters, table, pagination and CSV export.
// Clicking any row opens /admin/applications/:applicationId.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { exportAdminApplications, getAdminApplications } from "../../api/adminApplications";
import { getAdminServices } from "../../api/adminServices";
import { getGovernorates } from "../../api/reference";
import EmptyState from "../../components/EmptyState";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import Pagination from "../../components/Pagination";
import Spinner from "../../components/Spinner";
import StatusBadge from "../../components/StatusBadge";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { saveFile } from "../../utils/download";
import { formatDate } from "../../utils/format";
import { getErrorText } from "../../utils/validators";
import QueueFilters from "./reviewQueue/QueueFilters";

const emptyFilters = { statuses: [], serviceId: "", governorate: "", overdue: false, q: "", fromDate: "", toDate: "", sort: "-submittedAt" };

export default function ReviewQueue() {
  const { language, t, localize } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();

  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [services, setServices] = useState([]);
  const [governorates, setGovernorates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [errorCode, setErrorCode] = useState("");

  function buildFilterParams() {
    const params = { sort: filters.sort };
    if (filters.statuses.length > 0) params.status = filters.statuses.join(",");
    if (filters.serviceId) params.serviceId = filters.serviceId;
    if (filters.governorate) params.governorate = filters.governorate;
    if (filters.overdue) params.overdue = "true";
    if (filters.q) params.q = filters.q;
    if (filters.fromDate) params.submittedFrom = new Date(filters.fromDate + "T00:00:00").toISOString();
    if (filters.toDate) params.submittedTo = new Date(filters.toDate + "T23:59:59.999").toISOString();
    return params;
  }

  const isRangeInvalid = Boolean(filters.fromDate && filters.toDate && filters.fromDate > filters.toDate);

  async function loadQueue() {
    if (isRangeInvalid) return;
    setIsLoading(true);
    setErrorCode("");
    try {
      const result = await getAdminApplications({ ...buildFilterParams(), page: page, pageSize: 20 });
      setRows(result.data || []);
      setMeta(result.meta || null);
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    getAdminServices().then((res) => setServices(res.data || [])).catch(() => {});
    getGovernorates().then((res) => setGovernorates(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadQueue();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, page]);

  async function handleExportClick() {
    setIsExporting(true);
    try {
      const response = await exportAdminApplications(buildFilterParams());
      saveFile(response);
    } catch (error) {
      toast.error(error.code === "EXPORT_TOO_LARGE" ? t("adminReview.export.tooLarge") : getErrorText(error.code, t, "adminReview.errors."));
    }
    setIsExporting(false);
  }

  function getGovName(code) {
    const found = governorates.find((item) => item.code === code);
    return found ? localize(found.name) : code || "—";
  }

  return (
    <div>
      <PageHeader
        title={t("adminReview.queue.title")}
        subtitle={t("adminReview.queue.subtitle")}
        actions={
          <button type="button" className="btn-primary" disabled={isExporting || isRangeInvalid} onClick={handleExportClick}>
            <span className="material-icons text-[18px]" aria-hidden="true">download</span>
            {isExporting ? t("adminReview.export.downloading") : t("adminReview.export.button")}
          </button>
        }
      />

      <QueueFilters
        filters={filters}
        services={services}
        governorates={governorates}
        onChange={(patch) => { setFilters({ ...filters, ...patch }); setPage(1); }}
        onReset={() => { setFilters(emptyFilters); setPage(1); }}
      />

      {isLoading && !isRangeInvalid ? <Spinner /> : null}
      {errorCode ? <ErrorMessage code={errorCode} onRetry={loadQueue} /> : null}
      {!isLoading && !errorCode && rows.length === 0 ? <EmptyState title={t("adminReview.queue.emptyTitle")} text={t("adminReview.queue.emptyText")} /> : null}

      {rows.length > 0 ? (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead>
              <tr>
                <th>{t("adminReview.columns.number")}</th>
                <th>{t("adminReview.columns.service")}</th>
                <th>{t("adminReview.columns.citizen")}</th>
                <th>{t("adminReview.columns.governorate")}</th>
                <th>{t("adminReview.columns.status")}</th>
                <th>{t("adminReview.columns.submitted")}</th>
                <th>{t("adminReview.columns.due")}</th>
                <th>{t("adminReview.columns.payment")}</th>
                <th>{t("adminReview.columns.delivery")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="cursor-pointer" onClick={() => navigate("/admin/applications/" + row.id)}>
                  <td dir="ltr" className="text-start font-semibold text-blue">{row.applicationNumber}</td>
                  <td>{localize(row.service.name)}</td>
                  <td>
                    <span className="font-semibold">{row.citizen && row.citizen.fullName}</span>
                    <span dir="ltr" className="block text-start font-mono text-xs text-muted">{row.citizen && row.citizen.nationalIdMasked}</span>
                  </td>
                  <td>{getGovName(row.governorate)}</td>
                  <td><StatusBadge kind="application" value={row.status} /></td>
                  <td>{formatDate(row.submittedAt, language)}</td>
                  <td>{formatDate(row.dueAt, language)} {row.isOverdue ? <span className="badge ms-1 bg-red-100 text-danger">{t("adminReview.overdue")}</span> : null}</td>
                  <td><StatusBadge kind="payment" value={row.paymentStatus} /></td>
                  <td>{row.deliveryStatus ? <StatusBadge kind="delivery" value={row.deliveryStatus} /> : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <Pagination meta={meta} onPageChange={setPage} />
    </div>
  );
}
