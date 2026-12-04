// Pagination.jsx: previous, next and numbered page buttons for paginated lists.
// Takes the contract meta object { page, totalPages, total } and calls onPageChange(nextPage).
import { useLanguage } from "../context/LanguageContext";

function buildPageList(currentPage, totalPages) {
  if (totalPages <= 7) {
    const allPages = [];
    for (let i = 1; i <= totalPages; i = i + 1) allPages.push(i);
    return allPages;
  }
  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  if (start > 2) pages.push("left-dots");
  for (let i = start; i <= end; i = i + 1) pages.push(i);
  if (end < totalPages - 1) pages.push("right-dots");
  pages.push(totalPages);
  return pages;
}

export function Pagination({ meta, onPageChange }) {
  const { t } = useLanguage();
  if (!meta || !meta.totalPages || meta.totalPages <= 1) return null;

  const page = meta.page;
  const totalPages = meta.totalPages;
  const items = buildPageList(page, totalPages);
  const pageText = t("pagination.pageOf").replace("{page}", page).replace("{totalPages}", totalPages);
  const totalText = typeof meta.total === "number" ? " · " + t("pagination.showing").replace("{total}", meta.total) : "";

  return (
    <nav aria-label={t("pagination.label")} className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-xs text-muted">{pageText + totalText}</p>
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" className="btn-secondary btn-sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          {t("pagination.previous")}
        </button>
        {items.map((item) => {
          if (typeof item !== "number") {
            return <span key={item} aria-hidden="true" className="px-2 text-xs text-muted">…</span>;
          }
          const isCurrent = item === page;
          return (
            <button
              key={item}
              type="button"
              aria-current={isCurrent ? "page" : undefined}
              onClick={() => onPageChange(item)}
              className={isCurrent ? "btn-primary btn-sm min-w-[2rem]" : "btn-secondary btn-sm min-w-[2rem]"}
            >
              {item}
            </button>
          );
        })}
        <button type="button" className="btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          {t("pagination.next")}
        </button>
      </div>
    </nav>
  );
}

export default Pagination;
