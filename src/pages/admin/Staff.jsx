// Staff.jsx: admin directory of ADMIN and AGENT staff accounts (/admin/staff).
// Supports filtering by search, role, active status, sorting, creating and editing staff.
import { useEffect, useState } from "react";
import { getStaff } from "../../api/adminPeople";
import { getGovernorates } from "../../api/reference";
import EmptyState from "../../components/EmptyState";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import Pagination from "../../components/Pagination";
import Spinner from "../../components/Spinner";
import { useLanguage } from "../../context/LanguageContext";
import { formatDate } from "../../utils/format";
import StaffModal from "./staff/StaffModal";

export default function Staff() {
  const { language, t, localize } = useLanguage();
  const [filters, setFilters] = useState({ q: "", role: "", isActive: "", sort: "" });
  const [searchInput, setSearchInput] = useState("");
  const [searchError, setSearchError] = useState("");
  const [page, setPage] = useState(1);
  const [staff, setStaff] = useState([]);
  const [meta, setMeta] = useState(null);
  const [governorates, setGovernorates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState("");
  const [editing, setEditing] = useState(null); // null | "new" | staff object

  async function loadStaff() {
    setIsLoading(true);
    setErrorCode("");
    const params = { page: page, pageSize: 20 };
    if (filters.q) params.q = filters.q;
    if (filters.role) params.role = filters.role;
    if (filters.isActive) params.isActive = filters.isActive;
    if (filters.sort) params.sort = filters.sort;
    try {
      const result = await getStaff(params);
      setStaff(result.data || []);
      setMeta(result.meta || null);
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    getGovernorates().then((res) => setGovernorates(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadStaff();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, page]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    const clean = searchInput.trim();
    if (clean && (clean.length < 2 || clean.length > 100)) {
      setSearchError(t("adminPeople.filters.searchHint"));
      return;
    }
    setSearchError("");
    setFilters({ ...filters, q: clean });
    setPage(1);
  }

  function updateFilter(patch) {
    setFilters({ ...filters, ...patch });
    setPage(1);
  }

  function handleResetFilters() {
    setSearchInput("");
    setFilters({ q: "", role: "", isActive: "", sort: "" });
    setPage(1);
  }

  function getGovName(code) {
    const found = governorates.find((item) => item.code === code);
    return found ? localize(found.name) : code || "—";
  }

  const hasFilters = Boolean(filters.q || filters.role || filters.isActive || filters.sort);

  return (
    <div>
      <PageHeader title={t("adminPeople.staff.title")} subtitle={t("adminPeople.staff.subtitle")} actions={<button type="button" className="btn-primary" onClick={() => setEditing("new")}>{t("adminPeople.staff.add")}</button>} />

      <form onSubmit={handleSearchSubmit} className="card mb-4 grid gap-3 md:grid-cols-5">
        <div className="md:col-span-2">
          <label htmlFor="staff-q" className="label">{t("adminPeople.filters.search")}</label>
          <input id="staff-q" className="input" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
          {searchError ? (
            <p className="field-error">{searchError}</p>
          ) : (
            <p className="mt-1 text-xs text-muted">{t("adminPeople.filters.searchHint")}</p>
          )}
        </div>
        <div>
          <label htmlFor="staff-role" className="label">{t("adminPeople.filters.role")}</label>
          <select id="staff-role" className="select" value={filters.role} onChange={(event) => updateFilter({ role: event.target.value })}>
            <option value="">{t("adminPeople.filters.all")}</option>
            <option value="ADMIN">{t("adminPeople.roles.ADMIN")}</option>
            <option value="AGENT">{t("adminPeople.roles.AGENT")}</option>
          </select>
        </div>
        <div>
          <label htmlFor="staff-active" className="label">{t("adminPeople.filters.status")}</label>
          <select id="staff-active" className="select" value={filters.isActive} onChange={(event) => updateFilter({ isActive: event.target.value })}>
            <option value="">{t("adminPeople.filters.all")}</option>
            <option value="true">{t("adminPeople.active")}</option>
            <option value="false">{t("adminPeople.inactive")}</option>
          </select>
        </div>
        <div>
          <label htmlFor="staff-sort" className="label">{t("adminPeople.filters.sort")}</label>
          <select id="staff-sort" className="select" value={filters.sort} onChange={(event) => updateFilter({ sort: event.target.value })}>
            <option value="">{t("adminPeople.filters.newest")}</option>
            <option value="createdAt">{t("adminPeople.filters.oldest")}</option>
            <option value="fullName">{t("adminPeople.filters.nameAsc")}</option>
            <option value="-fullName">{t("adminPeople.filters.nameDesc")}</option>
          </select>
        </div>
        <div className="flex gap-2 md:col-span-5">
          <button type="submit" className="btn-primary btn-sm">{t("adminPeople.filters.apply")}</button>
          {hasFilters ? (
            <button type="button" className="btn-secondary btn-sm" onClick={handleResetFilters}>
              {t("adminPeople.filters.reset")}
            </button>
          ) : null}
        </div>
      </form>

      {isLoading ? <Spinner /> : null}
      {errorCode ? <ErrorMessage code={errorCode} onRetry={loadStaff} /> : null}
      {!isLoading && !errorCode && staff.length === 0 ? <EmptyState title={t("adminPeople.staff.emptyTitle")} text={t("adminPeople.staff.emptyText")} /> : null}

      {staff.length > 0 ? (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead>
              <tr>
                <th>{t("adminPeople.staff.fullName")}</th>
                <th>{t("adminPeople.staff.email")}</th>
                <th>{t("adminPeople.staff.phone")}</th>
                <th>{t("adminPeople.staff.role")}</th>
                <th>{t("adminPeople.staff.governorate")}</th>
                <th>{t("adminPeople.filters.status")}</th>
                <th>{t("adminPeople.created")}</th>
                <th>{t("adminPeople.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((member) => (
                <tr key={member.id}>
                  <td className="font-semibold">{member.fullName}</td>
                  <td dir="ltr" className="text-start">{member.email}</td>
                  <td dir="ltr" className="text-start">{member.phone}</td>
                  <td>{t("adminPeople.roles." + member.role)}</td>
                  <td>{getGovName(member.governorate)}</td>
                  <td><span className={"badge " + (member.isActive ? "bg-green-100 text-success" : "bg-red-100 text-danger")}>{member.isActive ? t("adminPeople.active") : t("adminPeople.inactive")}</span></td>
                  <td>{formatDate(member.createdAt, language)}</td>
                  <td><button type="button" className="btn-secondary btn-sm" onClick={() => setEditing(member)}>{t("adminPeople.edit")}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <Pagination meta={meta} onPageChange={setPage} />

      {editing ? <StaffModal staff={editing === "new" ? null : editing} governorates={governorates} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); loadStaff(); }} /> : null}
    </div>
  );
}
