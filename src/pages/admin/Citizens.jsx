// Citizens.jsx: admin citizens directory (/admin/citizens) with search, status filter and activate/deactivate switch.
// Uses ConfirmDialog before changing a citizen's active status.
import { useEffect, useState } from "react";
import { getCitizens, setCitizenActive } from "../../api/adminPeople";
import ConfirmDialog from "../../components/ConfirmDialog";
import EmptyState from "../../components/EmptyState";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import Pagination from "../../components/Pagination";
import Spinner from "../../components/Spinner";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { formatDate } from "../../utils/format";
import { getErrorText } from "../../utils/validators";

export default function Citizens() {
  const { language, t } = useLanguage();
  const toast = useToast();

  const [queryText, setQueryText] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [searchError, setSearchError] = useState("");
  const [isActiveFilter, setIsActiveFilter] = useState("");
  const [page, setPage] = useState(1);
  const [citizens, setCitizens] = useState([]);
  const [meta, setMeta] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState("");
  const [pendingCitizen, setPendingCitizen] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);

  async function loadCitizens() {
    setIsLoading(true);
    setErrorCode("");
    const params = { page: page, pageSize: 20 };
    if (queryText) params.q = queryText;
    if (isActiveFilter) params.isActive = isActiveFilter;
    try {
      const result = await getCitizens(params);
      setCitizens(result.data || []);
      setMeta(result.meta || null);
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    loadCitizens();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryText, isActiveFilter, page]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    const clean = searchInput.trim();
    if (clean && (clean.length < 3 || clean.length > 100)) {
      setSearchError(t("adminPeople.citizens.searchHint"));
      return;
    }
    setSearchError("");
    setQueryText(clean);
    setPage(1);
  }

  function handleResetFilters() {
    setSearchInput("");
    setQueryText("");
    setIsActiveFilter("");
    setPage(1);
  }

  async function handleConfirmToggle() {
    if (!pendingCitizen) return;
    const nextActive = !pendingCitizen.isActive;
    setIsUpdating(true);
    try {
      await setCitizenActive(pendingCitizen.id, nextActive);
      toast.success(t(nextActive ? "adminPeople.citizens.activated" : "adminPeople.citizens.deactivated"));
      setPendingCitizen(null);
      await loadCitizens();
    } catch (error) {
      toast.error(getErrorText(error.code, t, "adminPeople.errors."));
      setPendingCitizen(null);
    }
    setIsUpdating(false);
  }

  return (
    <div>
      <PageHeader title={t("adminPeople.citizens.title")} subtitle={t("adminPeople.citizens.subtitle")} />

      <form onSubmit={handleSearchSubmit} className="card mb-4 grid gap-3 md:grid-cols-3">
        <div>
          <label htmlFor="citizen-q" className="label">{t("adminPeople.filters.search")}</label>
          <input
            id="citizen-q"
            className="input"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
          {searchError ? (
            <p className="field-error">{searchError}</p>
          ) : (
            <p className="mt-1 text-xs text-muted">{t("adminPeople.citizens.searchHint")}</p>
          )}
        </div>
        <div>
          <label htmlFor="citizen-active" className="label">{t("adminPeople.filters.status")}</label>
          <select
            id="citizen-active"
            className="select"
            value={isActiveFilter}
            onChange={(event) => {
              setIsActiveFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="">{t("adminPeople.filters.all")}</option>
            <option value="true">{t("adminPeople.active")}</option>
            <option value="false">{t("adminPeople.inactive")}</option>
          </select>
        </div>
        <div className="flex items-end gap-2">
          <button type="submit" className="btn-primary btn-sm">{t("adminPeople.filters.apply")}</button>
          {queryText || isActiveFilter ? (
            <button type="button" className="btn-secondary btn-sm" onClick={handleResetFilters}>
              {t("adminPeople.filters.reset")}
            </button>
          ) : null}
        </div>
      </form>

      {isLoading ? <Spinner /> : null}
      {errorCode ? <ErrorMessage code={errorCode} onRetry={loadCitizens} /> : null}
      {!isLoading && !errorCode && citizens.length === 0 ? <EmptyState title={t("adminPeople.citizens.emptyTitle")} text={t("adminPeople.citizens.emptyText")} /> : null}

      {citizens.length > 0 ? (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead>
              <tr>
                <th>{t("adminPeople.staff.fullName")}</th>
                <th>{t("adminPeople.citizens.nationalId")}</th>
                <th>{t("adminPeople.staff.email")}</th>
                <th>{t("adminPeople.staff.phone")}</th>
                <th>{t("adminPeople.created")}</th>
                <th>{t("adminPeople.filters.status")}</th>
              </tr>
            </thead>
            <tbody>
              {citizens.map((citizen) => (
                <tr key={citizen.id}>
                  <td className="font-semibold">{citizen.fullName}</td>
                  <td dir="ltr" className="text-start font-mono">{citizen.nationalIdMasked}</td>
                  <td dir="ltr" className="text-start">{citizen.email}</td>
                  <td dir="ltr" className="text-start">{citizen.phone}</td>
                  <td>{formatDate(citizen.createdAt, language)}</td>
                  <td>
                    <button type="button" role="switch" aria-checked={citizen.isActive} onClick={() => setPendingCitizen(citizen)} className="inline-flex items-center gap-2 text-sm font-semibold">
                      <span dir="ltr" className={"relative inline-flex h-6 w-11 items-center rounded-full " + (citizen.isActive ? "bg-blue" : "bg-line")}>
                        <span className={"absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform " + (citizen.isActive ? "translate-x-5" : "translate-x-0")} />
                      </span>
                      {citizen.isActive ? t("adminPeople.active") : t("adminPeople.inactive")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <Pagination meta={meta} onPageChange={setPage} />

      <ConfirmDialog
        isOpen={Boolean(pendingCitizen)} onClose={() => setPendingCitizen(null)} onConfirm={handleConfirmToggle} isLoading={isUpdating}
        title={pendingCitizen ? t(pendingCitizen.isActive ? "adminPeople.citizens.deactivateTitle" : "adminPeople.citizens.activateTitle") : ""}
        message={pendingCitizen ? t(pendingCitizen.isActive ? "adminPeople.citizens.deactivateMessage" : "adminPeople.citizens.activateMessage").replace("{name}", pendingCitizen.fullName) : ""}
      />
    </div>
  );
}
