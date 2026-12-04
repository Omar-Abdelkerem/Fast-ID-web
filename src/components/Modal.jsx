// Modal.jsx: accessible popup dialog. Locks background scrolling, moves focus inside,
// traps Tab, and closes on Escape or clicking outside.
import { useEffect, useRef } from "react";
import { useLanguage } from "../context/LanguageContext";

const sizeStyles = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl" };
const focusableSelector = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({ isOpen, onClose, title, children, footer, size = "md" }) {
  const { t } = useLanguage();
  const dialogRef = useRef(null);
  const visible = Boolean(isOpen);

  useEffect(() => {
    if (!visible) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    if (dialogRef.current) {
      const items = dialogRef.current.querySelectorAll(focusableSelector);
      if (items.length > 0) items[0].focus();
      else dialogRef.current.focus();
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        if (onClose) onClose();
        return;
      }
      if (event.key === "Tab" && dialogRef.current) {
        const items = dialogRef.current.querySelectorAll(focusableSelector);
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus && previousFocus.focus) previousFocus.focus();
    };
  }, [visible, onClose]);

  if (!visible) return null;
  const widthClass = sizeStyles[size] || sizeStyles.md;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 backdrop-blur-[1px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && onClose) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        className={"w-full max-h-[90vh] overflow-y-auto rounded-2xl border border-line bg-white shadow-2xl dark:border-[#2f3670] dark:bg-[#1b2048] " + widthClass}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 dark:border-[#2f3670]">
          <h2 className="font-heading text-lg font-bold text-navy dark:text-white">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t("buttons.close")} className="rounded-lg px-2 py-1 text-muted hover:bg-sky hover:text-navy">
            ✕
          </button>
        </div>
        <div className="px-5 py-4 text-sm text-navy dark:text-sky">{children}</div>
        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-page/70 px-5 py-3.5 dark:border-[#2f3670] dark:bg-[#151a3d]">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default Modal;
