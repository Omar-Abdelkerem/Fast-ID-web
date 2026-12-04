// FailForm.jsx: lets a delivery agent report a failed delivery attempt with a reason code and optional note.
// Used only by src/pages/agent/DeliveryDetail.jsx.
import { useState } from "react";
import { failAgentDelivery } from "../../../api/agentDeliveries";
import { useLanguage } from "../../../context/LanguageContext";
import { useToast } from "../../../context/ToastContext";

const failureReasons = ["RECIPIENT_ABSENT", "WRONG_ADDRESS", "REFUSED", "UNREACHABLE", "OTHER"];

export default function FailForm({ deliveryId, isEmphasised, onDone }) {
  const { t } = useLanguage();
  const toast = useToast();
  const [isOpen, setIsOpen] = useState(Boolean(isEmphasised));
  const [reasonCode, setReasonCode] = useState("RECIPIENT_ABSENT");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleFormSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      const body = { reasonCode: reasonCode };
      if (reason.trim()) body.reason = reason.trim();
      await failAgentDelivery(deliveryId, body);
      toast.success(t("agent.fail.success"));
      onDone();
    } catch (error) {
      toast.error(t("errors." + (error.code || "UNKNOWN")));
    }
    setIsSubmitting(false);
  }

  if (!isOpen && !isEmphasised) {
    return (
      <button type="button" onClick={() => setIsOpen(true)} className="btn-danger min-h-[48px] w-full">
        {t("agent.fail.button")}
      </button>
    );
  }

  return (
    <form onSubmit={handleFormSubmit} className="card space-y-3 border-danger">
      <h2 className="font-bold text-danger">{t("agent.fail.title")}</h2>
      <div>
        <label htmlFor="fail-reason-code" className="label">{t("agent.fail.reason")}</label>
        <select id="fail-reason-code" className="select" value={reasonCode} onChange={(e) => setReasonCode(e.target.value)}>
          {failureReasons.map((code) => <option key={code} value={code}>{t("agent.reasons." + code)}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="fail-note" className="label">{t("agent.fail.note")}</label>
        <textarea id="fail-note" rows={2} maxLength={300} className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} />
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => setIsOpen(false)} disabled={isSubmitting} className="btn-secondary flex-1">
          {t("buttons.cancel")}
        </button>
        <button type="submit" disabled={isSubmitting} className="btn-danger flex-1">
          {isSubmitting ? t("loading") : t("agent.fail.confirm")}
        </button>
      </div>
    </form>
  );
}
