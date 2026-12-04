// CancelApplicationModal.jsx: popup asking the citizen to confirm cancelling a SUBMITTED application.
// Includes an optional reason up to 300 characters. Used by ApplicationDetail.jsx.
import { useState } from "react";
import Modal from "../../../components/Modal";
import { useLanguage } from "../../../context/LanguageContext";

export default function CancelApplicationModal({ isOpen, onClose, onConfirm, isSubmitting }) {
  const { t } = useLanguage();
  const [reason, setReason] = useState("");
  const [errorText, setErrorText] = useState("");

  function handleConfirmClick() {
    if (reason.trim().length > 300) {
      setErrorText(t("applications.cancel.tooLong"));
      return;
    }
    setErrorText("");
    onConfirm(reason.trim());
  }

  const footer = (
    <>
      <button type="button" className="btn-secondary btn-sm" onClick={onClose} disabled={isSubmitting}>
        {t("applications.cancel.keep")}
      </button>
      <button type="button" className="btn-danger btn-sm" onClick={handleConfirmClick} disabled={isSubmitting}>
        {t("applications.cancel.confirm")}
      </button>
    </>
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t("applications.cancel.title")} footer={footer} size="sm">
      <p className="mb-3 text-sm">{t("applications.cancel.message")}</p>
      <label htmlFor="cancel-reason" className="label">{t("applications.cancel.reason")}</label>
      <textarea
        id="cancel-reason"
        rows={3}
        maxLength={400}
        className="textarea"
        value={reason}
        onChange={(event) => {
          setReason(event.target.value);
          setErrorText("");
        }}
        aria-invalid={errorText ? "true" : undefined}
      />
      {errorText ? <p className="field-error" role="alert">{errorText}</p> : null}
    </Modal>
  );
}
