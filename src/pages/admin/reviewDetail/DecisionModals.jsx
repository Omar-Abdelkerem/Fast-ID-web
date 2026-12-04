// DecisionModals.jsx: the 3 admin review popups (Approve, Reject with reason code, Revoke credential).
// Used only by src/pages/admin/ReviewDetail.jsx.
import { useState } from "react";
import Modal from "../../../components/Modal";
import { useLanguage } from "../../../context/LanguageContext";

const rejectCodes = ["INCOMPLETE_DOCUMENTS", "UNCLEAR_DOCUMENTS", "INVALID_DATA", "DUPLICATE_REQUEST", "OTHER"];

export function ApproveModal({ isOpen, onClose, isBusy, onSubmit }) {
  const { t } = useLanguage();
  const [note, setNote] = useState("");
  const footer = (
    <>
      <button type="button" className="btn-secondary btn-sm" onClick={onClose} disabled={isBusy}>{t("buttons.cancel")}</button>
      <button type="button" className="btn-primary btn-sm" onClick={() => onSubmit(note.trim())} disabled={isBusy}>{t("adminReview.approve.confirm")}</button>
    </>
  );
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t("adminReview.approve.title")} footer={footer} size="sm">
      <p className="mb-3 text-sm">{t("adminReview.approve.message")}</p>
      <label htmlFor="approve-note" className="label">{t("adminReview.approve.note")}</label>
      <textarea id="approve-note" rows={3} maxLength={500} className="textarea" value={note} onChange={(event) => setNote(event.target.value)} />
    </Modal>
  );
}

export function RejectModal({ isOpen, onClose, isBusy, onSubmit }) {
  const { t } = useLanguage();
  const [reasonCode, setReasonCode] = useState("INCOMPLETE_DOCUMENTS");
  const [reason, setReason] = useState("");
  const [errorText, setErrorText] = useState("");

  function handleConfirmClick() {
    if (reason.trim().length < 10) {
      setErrorText(t("adminReview.validation.reasonLength"));
      return;
    }
    setErrorText("");
    onSubmit(reasonCode, reason.trim());
  }

  const footer = (
    <>
      <button type="button" className="btn-secondary btn-sm" onClick={onClose} disabled={isBusy}>{t("buttons.cancel")}</button>
      <button type="button" className="btn-danger btn-sm" onClick={handleConfirmClick} disabled={isBusy}>{t("adminReview.reject.confirm")}</button>
    </>
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t("adminReview.reject.title")} footer={footer} size="sm">
      <div className="space-y-3">
        <div>
          <label htmlFor="reject-code" className="label">{t("adminReview.reject.reasonCode")}</label>
          <select id="reject-code" className="select" value={reasonCode} onChange={(event) => setReasonCode(event.target.value)}>
            {rejectCodes.map((code) => <option key={code} value={code}>{t("adminReview.reasonCodes." + code)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="reject-reason" className="label">{t("adminReview.reject.reason")}</label>
          <p className="mb-1 text-xs text-muted">{t("adminReview.reject.visibleToCitizen")}</p>
          <textarea id="reject-reason" rows={3} maxLength={500} className="textarea" value={reason} onChange={(event) => { setReason(event.target.value); setErrorText(""); }} />
          {errorText ? <p className="field-error" role="alert">{errorText}</p> : null}
        </div>
      </div>
    </Modal>
  );
}

export function RevokeModal({ isOpen, onClose, isBusy, onSubmit }) {
  const { t } = useLanguage();
  const [reason, setReason] = useState("");
  const [errorText, setErrorText] = useState("");

  function handleConfirmClick() {
    if (reason.trim().length < 10) {
      setErrorText(t("adminReview.validation.reasonLength"));
      return;
    }
    setErrorText("");
    onSubmit(reason.trim());
  }

  const footer = (
    <>
      <button type="button" className="btn-secondary btn-sm" onClick={onClose} disabled={isBusy}>{t("buttons.cancel")}</button>
      <button type="button" className="btn-danger btn-sm" onClick={handleConfirmClick} disabled={isBusy}>{t("adminReview.revoke.confirm")}</button>
    </>
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t("adminReview.revoke.title")} footer={footer} size="sm">
      <p className="mb-3 text-sm">{t("adminReview.revoke.message")}</p>
      <label htmlFor="revoke-reason" className="label">{t("adminReview.revoke.reason")}</label>
      <textarea id="revoke-reason" rows={3} maxLength={500} className="textarea" value={reason} onChange={(event) => { setReason(event.target.value); setErrorText(""); }} />
      {errorText ? <p className="field-error" role="alert">{errorText}</p> : null}
    </Modal>
  );
}
