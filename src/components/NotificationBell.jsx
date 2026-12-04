// NotificationBell.jsx: header bell showing unread count, live SSE updates (with 30s polling fallback)
// and a dropdown with the latest 5 notifications. Does nothing while user.mustChangePassword is true.
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getNotifications, getNotificationsStreamUrl, getUnreadCount, markAllNotificationsRead, markNotificationRead } from "../api/notifications";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useToast } from "../context/ToastContext";
import { useMocks } from "../mock/store";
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
  const [hasError, setHasError] = useState(false);
  const [usePolling, setUsePolling] = useState(useMocks || typeof EventSource === "undefined");

  const isAllowed = Boolean(user && !user.mustChangePassword);

  async function loadUnreadCount() {
    try {
      const result = await getUnreadCount();
      setUnreadCount(result.data.unreadCount || 0);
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

  // Open the live SSE stream once; if it fails (or in mock mode), fall back to 30s polling.
  useEffect(() => {
    if (!isAllowed) return;
    loadUnreadCount();
    if (usePolling) {
      const timerId = setInterval(loadUnreadCount, 30000);
      return () => clearInterval(timerId);
    }
    const stream = new EventSource(getNotificationsStreamUrl(), { withCredentials: true });
    stream.addEventListener("notification", (event) => {
      try {
        const incoming = JSON.parse(event.data);
        setUnreadCount((count) => count + 1);
        toast.info(localize(incoming.title));
        window.dispatchEvent(new CustomEvent("fastid:notifications-changed"));
      } catch {
        // Ignore malformed event payloads.
      }
    });
    stream.onerror = () => {
      stream.close();
      setUsePolling(true);
    };
    return () => stream.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAllowed, usePolling]);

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
    if (action === "CLOSE") { setIsOpen(false); return; }
    if (action === "MARK_ALL") {
      await markAllNotificationsRead();
      setUnreadCount(0);
      setItems((list) => list.map((item) => ({ ...item, isRead: true })));
      window.dispatchEvent(new CustomEvent("fastid:notifications-changed"));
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
  }

  const badgeText = unreadCount > 9 ? "9+" : String(unreadCount);

  return (
    <div ref={boxRef} className="relative">
      <button type="button" onClick={handleBellClick} aria-label={t("notifications.bell.label")} className="relative inline-flex items-center justify-center rounded-xl border border-line bg-white p-2 text-navy hover:bg-sky dark:border-[#2f3670] dark:bg-[#1b2048] dark:text-sky dark:hover:bg-[#232963]">
        <span className="material-icons text-[18px]" aria-hidden="true">notifications</span>
        {unreadCount > 0 ? <span className="absolute -end-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">{badgeText}</span> : null}
      </button>
      {isOpen ? <NotificationDropdown items={items} isLoading={isLoading} hasError={hasError} unreadCount={unreadCount} onRetry={loadLatest} onItemClick={handleDropdownAction} /> : null}
    </div>
  );
}
