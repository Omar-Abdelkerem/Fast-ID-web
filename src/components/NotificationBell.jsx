// NotificationBell.jsx: header bell showing unread count, live SSE updates (with 30s polling fallback)
// and a dropdown with the latest 5 notifications. Does nothing while user.mustChangePassword is true.
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getNotifications, getNotificationsStreamUrl, getUnreadCount, markAllNotificationsRead, markNotificationRead } from "../api/notifications";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useToast } from "../context/ToastContext";
import { getNotificationLink } from "../utils/roles";
import NotificationDropdown from "./NotificationDropdown";

export default function NotificationBell() {
  const { user } = useAuth();
  const { t, localize } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();
  const boxRef = useRef(null);

  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [usePolling, setUsePolling] = useState(typeof EventSource === "undefined");

  const isAllowed = Boolean(user && !user.mustChangePassword);
  const userId = user ? user.id : "";

  async function loadUnreadCount() {
    try {
      const result = await getUnreadCount();
      setUnreadCount(result.data.count || 0);
    } catch {
      // Ignore background count errors so we do not spam the user.
    }
  }

  async function loadLatest() {
    setIsLoading(true);
    setHasError(false);
    try {
      const result = await getNotifications({ page: 1, pageSize: 5 });
      setItems(result.data || []);
    } catch {
      setHasError(true);
    }
    setIsLoading(false);
  }

  // Open the live SSE stream once per logged-in user; fall back to 30s polling if it fails.
  useEffect(() => {
    if (!isAllowed) {
      setUnreadCount(0);
      setItems([]);
      if (typeof EventSource !== "undefined") setUsePolling(false);
      return;
    }
    loadUnreadCount();
    const handleSync = () => loadUnreadCount();
    window.addEventListener("fastid:notifications-changed", handleSync);
    if (usePolling) {
      const timerId = setInterval(loadUnreadCount, 30000);
      return () => {
        clearInterval(timerId);
        window.removeEventListener("fastid:notifications-changed", handleSync);
      };
    }
    let hasConnectedOnce = false;
    const stream = new EventSource(getNotificationsStreamUrl(), { withCredentials: true });
    stream.addEventListener("open", () => {
      if (hasConnectedOnce) {
        loadUnreadCount();
        loadLatest();
        window.dispatchEvent(new CustomEvent("fastid:notifications-changed"));
      }
      hasConnectedOnce = true;
    });
    stream.addEventListener("notification", (event) => {
      try {
        const incoming = JSON.parse(event.data);
        setUnreadCount((count) => count + 1);
        setItems((list) => [incoming, ...list.filter((item) => item.id !== incoming.id)].slice(0, 5));
        toast.info(localize(incoming.title));
        window.dispatchEvent(new CustomEvent("fastid:notifications-changed"));
      } catch {
        // Ignore malformed event payloads.
      }
    });
    // A dropped connection is retried by the browser itself. CLOSED means the server refused
    // the stream (401, 429...), so we poll instead.
    stream.onerror = () => {
      if (stream.readyState === EventSource.CLOSED) setUsePolling(true);
    };
    return () => {
      stream.close();
      window.removeEventListener("fastid:notifications-changed", handleSync);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAllowed, userId, usePolling]);

  // Close the dropdown when the user clicks outside or presses Escape.
  useEffect(() => {
    if (!isOpen) return;
    function handleOutsideClick(event) {
      if (boxRef.current && !boxRef.current.contains(event.target)) setIsOpen(false);
    }
    function handleEscape(event) {
      if (event.key === "Escape") setIsOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  if (!isAllowed) return null;

  function handleBellClick() {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);
    if (nextOpen) loadLatest();
  }

  async function handleDropdownAction(action) {
    if (action === "CLOSE") {
      setIsOpen(false);
      return;
    }
    if (isUpdating) return;
    setIsUpdating(true);
    try {
      if (action === "MARK_ALL") {
        await markAllNotificationsRead();
        setUnreadCount(0);
        setItems((list) => list.map((item) => ({ ...item, isRead: true })));
        toast.success(t("notifications.toasts.allRead"));
        window.dispatchEvent(new CustomEvent("fastid:notifications-changed"));
        setIsUpdating(false);
        return;
      }
      if (!action.isRead) {
        await markNotificationRead(action.id);
        setUnreadCount((count) => Math.max(0, count - 1));
        window.dispatchEvent(new CustomEvent("fastid:notifications-changed"));
      }
      setIsOpen(false);
      const link = getNotificationLink(action);
      if (link) navigate(link);
    } catch {
      toast.error(t("errors.UNKNOWN"));
    }
    setIsUpdating(false);
  }

  const badgeText = unreadCount > 9 ? "9+" : String(unreadCount);
  const bellLabel = unreadCount > 0
    ? t("notifications.bell.unreadCount").replace("{count}", String(unreadCount))
    : t("notifications.bell.label");

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={handleBellClick}
        aria-label={bellLabel}
        aria-haspopup="true"
        aria-expanded={isOpen}
        className="relative inline-flex items-center justify-center rounded-xl border border-line bg-white p-2 text-navy hover:bg-sky dark:border-[#2f3670] dark:bg-[#1b2048] dark:text-sky dark:hover:bg-[#232963]"
      >
        <span className="material-icons text-[18px]" aria-hidden="true">notifications</span>
        {unreadCount > 0 ? (
          <span className="absolute -end-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
            {badgeText}
          </span>
        ) : null}
      </button>
      {isOpen ? (
        <NotificationDropdown
          items={items}
          isLoading={isLoading}
          hasError={hasError}
          unreadCount={unreadCount}
          onRetry={loadLatest}
          onItemClick={handleDropdownAction}
        />
      ) : null}
    </div>
  );
}
