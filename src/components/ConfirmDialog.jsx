// ConfirmDialog.jsx: confirmation popup built on Modal for actions like delete or cancel.
// Disables closing while isLoading is true so the user does not double-click.
import { useLanguage } from "../context/LanguageContext";
import Modal from "./Modal";

export function ConfirmDialog({ isOpen, onClose, onConfirm, title, message, isLoading }) {
  const { t } = useLanguage();
  const handleSafeClose = isLoading ? () => {} : onClose;

  const footer = (
    <>
      <button type="button" onClick={handleSafeClose} disabled={isLoading} className="btn-secondary btn-sm">
        {t("buttons.cancel")}
      </button>
      <button type="button" onClick={onConfirm} disabled={isLoading} className="btn-danger btn-sm">
        {isLoading ? t("loading") : t("buttons.confirm")}
      </button>
    </>
  );

  return (
    <Modal isOpen={isOpen} onClose={handleSafeClose} title={title} footer={footer} size="sm">
      <p>{message}</p>
    </Modal>
  );
}

export default ConfirmDialog;
