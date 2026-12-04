// NotificationDropdown.jsx: the popup list of the latest 5 notifications under NotificationBell.
// Used only by src/components/NotificationBell.jsx.
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { formatDateTime } from "../utils/format";

export default function NotificationDropdown({ items, isLoading, hasError, unreadCount, onRetry, onItemClick }) {
  const { language, t, localize } = useLanguage();

  return (
    <div className="absolute end-0 top-12 z-40 w-80 max-w-[90vw] rounded-2xl border border-line bg-white shadow-xl dark:border-[#2f3670] dark:bg-[#1b2048]">
      <div className="flex items-center justify-between border-b border-line px-4 py-3 dark:border-[#2f3670]">
        <h2 className="text-sm font-bold text-navy dark:text-white">{t("notifications.bell.label")}</h2>
        {unreadCount > 0 ? (
          <button type="button" onClick={() => onItemClick("MARK_ALL")} className="text-xs font-semibold text-blue hover:underline dark:text-[#8da0ff]">
            {t("notifications.actions.markAllRead")}
          </button>
        ) : null}
      </div>

      <div className="max-h-80 overflow-y-auto divide-y divide-line dark:divide-[#2f3670]">
        {isLoading ? <p className="p-4 text-center text-xs text-muted">{t("loading")}</p> : null}
        {hasError ? (
          <div className="p-4 text-center">
            <p className="text-xs text-danger">{t("notifications.bell.loadError")}</p>
            <button type="button" onClick={onRetry} className="btn-secondary btn-sm mt-2">{t("notifications.bell.retry")}</button>
          </div>
        ) : null}
        {!isLoading && !hasError && items.length === 0 ? (
          <p className="p-4 text-center text-xs text-muted">{t("notifications.bell.empty")}</p>
        ) : null}
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onItemClick(item)}
            className={"block w-full px-4 py-3 text-start transition-colors hover:bg-page dark:hover:bg-white/5 " + (item.isRead ? "" : "bg-sky/40 dark:bg-[#232963]/50")}
          >
            <p className="text-xs font-bold text-navy dark:text-white">{localize(item.title)}</p>
            <p className="mt-0.5 line-clamp-2 text-xs text-muted">{localize(item.body)}</p>
            <p className="mt-1 text-[11px] text-muted">{formatDateTime(item.createdAt, language)}</p>
          </button>
        ))}
      </div>

      <div className="border-t border-line px-4 py-2.5 text-center dark:border-[#2f3670]">
        <Link to="/notifications" onClick={() => onItemClick("CLOSE")} className="link text-xs">
          {t("notifications.bell.viewAll")}
        </Link>
      </div>
    </div>
  );
}
