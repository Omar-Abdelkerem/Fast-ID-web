// ToastContext.jsx: shows short success, error and info messages at the top of the screen.
// Used by main.jsx (ToastProvider) and by any page through useToast().
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useLanguage } from "./LanguageContext";

const ToastContext = createContext(null);

const styleByType = {
  success: "border-success/30 bg-success-bg text-success-dark",
  error: "border-danger/30 bg-danger-bg text-danger",
  info: "border-blue/30 bg-sky text-navy",
};

export function ToastProvider({ children }) {
  const { t } = useLanguage();
  const [toasts, setToasts] = useState([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef(new Map());

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timerId of timers.values()) clearTimeout(timerId);
      timers.clear();
    };
  }, []);

  function dismissToast(id) {
    const timerId = timersRef.current.get(id);
    if (timerId) {
      clearTimeout(timerId);
      timersRef.current.delete(id);
    }
    setToasts((list) => list.filter((item) => item.id !== id));
  }

  function addToast(type, message) {
    if (!message) return;
    const id = nextIdRef.current;
    nextIdRef.current = nextIdRef.current + 1;
    setToasts((list) => [...list, { id: id, type: type, message: message }]);
    const timerId = setTimeout(() => dismissToast(id), 5000);
    timersRef.current.set(id, timerId);
  }

  const toastApi = {
    success: (message) => addToast("success", message),
    error: (message) => addToast("error", message),
    info: (message) => addToast("info", message),
  };

  return (
    <ToastContext.Provider value={toastApi}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-end gap-2 px-4">
        {toasts.map((item) => (
          <div
            key={item.id}
            role={item.type === "error" ? "alert" : "status"}
            aria-live={item.type === "error" ? "assertive" : "polite"}
            className={"pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg " + styleByType[item.type]}
          >
            <p className="flex-1">{item.message}</p>
            <button type="button" onClick={() => dismissToast(item.id)} aria-label={t("buttons.close")} className="text-xs font-bold opacity-70 hover:opacity-100">
              ✕
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  return useContext(ToastContext);
}
