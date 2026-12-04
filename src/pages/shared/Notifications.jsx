// Notifications.jsx: notifications center (/notifications) with All/Unread filter, pagination and mark-read actions.
// Listens to "fastid:notifications-changed" so live SSE updates refresh the list automatically.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "../../api/notifications";
import EmptyState from "../../components/EmptyState";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import Pagination from "../../components/Pagination";
import Spinner from "../../components/Spinner";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { formatDateTime } from "../../utils/format";
import { getNotificationLink } from "../../utils/roles";
import { getErrorText } from "../../utils/validators";

export default function Notifications() {
  const { language, t, localize } = useLanguage();
  const toast = useToast();

  const [isUnreadOnly, setIsUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [errorCode, setErrorCode] = useState("");

  async function loadNotifications() {
    setIsLoading(true);
    setErrorCode("");
    const params = { page: page, pageSize: 10 };
    if (isUnreadOnly) params.isRead = "false";
    try {
      const result = await getNotifications(params);
      setItems(result.data || []);
      setMeta(result.meta || null);
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    loadNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isUnreadOnly, page]);

  useEffect(() => {
    const handleLive = () => loadNotifications();
    window.addEventListener("fastid:notifications-changed", handleLive);
    return () => window.removeEventListener("fastid:notifications-changed", handleLive);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isUnreadOnly, page]);

  async function handleMarkRead(id) {
    setIsUpdating(true);
    try {
      await markNotificationRead(id);
      window.dispatchEvent(new CustomEvent("fastid:notifications-changed"));
    } catch (error) {
      toast.error(getErrorText(error.code, t, "notifications.errors."));
    }
    setIsUpdating(false);
  }

  async function handleMarkAllRead() {
    setIsUpdating(true);
    try {
      await markAllNotificationsRead();
      toast.success(t("notifications.toasts.allRead"));
      window.dispatchEvent(new CustomEvent("fastid:notifications-changed"));
    } catch (error) {
      toast.error(getErrorText(error.code, t, "notifications.errors."));
    }
    setIsUpdating(false);
  }

  function getTypeLabel(type) {
    const key = "notifications.types." + type;
    return t(key) !== key ? t(key) : t("notifications.types.OTHER");
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={t("notifications.title")}
        subtitle={t("notifications.subtitle")}
        actions={
          <button type="button" className="btn-secondary btn-sm" disabled={isUpdating} onClick={handleMarkAllRead}>
            {isUpdating ? t("notifications.actions.markingAll") : t("notifications.actions.markAllRead")}
          </button>
        }
      />

      <div className="mb-4 flex items-center gap-2">
        <button type="button" onClick={() => { setIsUnreadOnly(false); setPage(1); }} className={!isUnreadOnly ? "btn-primary btn-sm" : "btn-secondary btn-sm"}>
          {t("notifications.filters.all")}
        </button>
        <button type="button" onClick={() => { setIsUnreadOnly(true); setPage(1); }} className={isUnreadOnly ? "btn-primary btn-sm" : "btn-secondary btn-sm"}>
          {t("notifications.filters.unread")}
        </button>
      </div>

      {isLoading ? <Spinner /> : null}
      {errorCode ? <ErrorMessage code={errorCode} onRetry={loadNotifications} /> : null}
      {!isLoading && !errorCode && items.length === 0 ? (
        <EmptyState
          title={isUnreadOnly ? t("notifications.empty.unreadTitle") : t("notifications.empty.allTitle")}
          text={isUnreadOnly ? t("notifications.empty.unreadText") : t("notifications.empty.allText")}
        />
      ) : null}

      {items.length > 0 ? (
        <div className="card overflow-hidden p-0">
          <ul className="divide-y divide-line dark:divide-[#2f3670]">
            {items.map((item) => {
              const target = getNotificationLink(item);
              return (
                <li key={item.id} className={"flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between " + (!item.isRead ? "bg-sky/40 dark:bg-[#232963]/50" : "")}>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="badge bg-sky text-navy dark:bg-[#232963] dark:text-sky">{getTypeLabel(item.type)}</span>
                      {!item.isRead ? <span className="badge bg-blue/10 text-blue dark:text-[#8da0ff]">{t("notifications.status.unread")}</span> : null}
                      <span className="text-xs text-muted">{formatDateTime(item.createdAt, language)}</span>
                    </div>
                    {target ? (
                      <Link to={target} onClick={() => { if (!item.isRead) handleMarkRead(item.id); }} className="block text-base font-bold hover:underline">
                        {localize(item.title)}
                      </Link>
                    ) : <p className="text-base font-bold">{localize(item.title)}</p>}
                    <p className="text-sm text-muted">{localize(item.body)}</p>
                  </div>
                  {!item.isRead ? (
                    <button type="button" className="btn-secondary btn-sm shrink-0" disabled={isUpdating} onClick={() => handleMarkRead(item.id)}>
                      {t("notifications.actions.markRead")}
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
      <Pagination meta={meta} onPageChange={setPage} />
    </div>
  );
}
