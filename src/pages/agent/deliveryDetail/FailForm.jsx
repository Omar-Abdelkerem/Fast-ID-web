// FailForm.jsx: lets a delivery agent report a failed delivery attempt with a reason code and optional note.
// Used only by src/pages/agent/DeliveryDetail.jsx.
import { useState } from "react";
import { failAgentDelivery } from "../../../api/agentDeliveries";
import { useLanguage } from "../../../context/LanguageContext";
import { useToast } from "../../../context/ToastContext";
import { getErrorText } from "../../../utils/validators";

const failureReasons = ["CITIZEN_UNAVAILABLE", "WRONG_ADDRESS", "CITIZEN_REFUSED", "OTHER"];

export default function FailForm({ deliveryId, isEmphasised, onDone }) {
  const { t } = useLanguage();
  const toast = useToast();
  const [isOpen, setIsOpen] = useState(Boolean(isEmphasised));
  const [reasonCode, setReasonCode] = useState("CITIZEN_UNAVAILABLE");
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleFormSubmit(event) {
    event.preventDefault();
    const cleanReason = reason.trim();
    if (reasonCode === "OTHER" && cleanReason.length < 5) {
      setReasonError(t("agent.fail.errors.reasonRequired"));
      return;
    }
    if (cleanReason.length > 300) {
      setReasonError(t("agent.fail.errors.reasonTooLong"));
      return;
    }
    setReasonError("");
    setIsSubmitting(true);
    try {
      const body = { reasonCode: reasonCode };
      if (cleanReason) body.reason = cleanReason;
      await failAgentDelivery(deliveryId, body);
      toast.success(t("agent.fail.success"));
      onDone();
    } catch (error) {
      toast.error(getErrorText(error.code, t, "agent.errors."));
      if (error.code === "INVALID_STATUS_TRANSITION") onDone();
    }
    setIsSubmitting(false);
  }

  if (!isOpen && !isEmphasised) {
    return (
      <button type="button" onClick={() => setIsOpen(true)} className="btn-danger min-h-[48px] w-full">
        {t("agent.fail.title")}
      </button>
    );
  }

  return (
    <form onSubmit={handleFormSubmit} className="card space-y-3 border-danger">
      <h2 className="font-bold text-danger">{t("agent.fail.title")}</h2>
      <div>
        <label htmlFor="fail-reason-code" className="label">{t("agent.fail.reasonCode")}</label>
        <select id="fail-reason-code" className="select" value={reasonCode} onChange={(e) => { setReasonCode(e.target.value); setReasonError(""); }}>
          {failureReasons.map((code) => <option key={code} value={code}>{t("agent.reasons." + code)}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="fail-note" className="label">
          {reasonCode === "OTHER" ? t("agent.fail.reasonRequired") : t("agent.fail.reasonOptional")}
        </label>
        <textarea id="fail-note" rows={2} maxLength={300} className="textarea" value={reason} aria-invalid={reasonError ? "true" : undefined} onChange={(e) => { setReason(e.target.value); setReasonError(""); }} />
        {reasonError ? <p role="alert" className="field-error">{reasonError}</p> : null}
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => setIsOpen(false)} disabled={isSubmitting} className="btn-secondary flex-1">
          {t("buttons.cancel")}
        </button>
        <button type="submit" disabled={isSubmitting} className="btn-danger flex-1">
          {isSubmitting ? t("agent.fail.sending") : t("agent.fail.submit")}
        </button>
      </div>
    </form>
  );
}
