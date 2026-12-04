// CodeEntry.jsx: 6-digit delivery handover code input for agents (handles wrong code and 5-try lock).
// Used only by src/pages/agent/DeliveryDetail.jsx.
import { useState } from "react";
import { confirmAgentDelivery } from "../../../api/agentDeliveries";
import { useLanguage } from "../../../context/LanguageContext";
import { useToast } from "../../../context/ToastContext";
import { getErrorText } from "../../../utils/validators";

export default function CodeEntry({ deliveryId, isLocked, onLocked, onDelivered, onRefresh }) {
  const { t } = useLanguage();
  const toast = useToast();
  const [code, setCode] = useState("");
  const [errorText, setErrorText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleFormSubmit(event) {
    event.preventDefault();
    const digits = code.replace(/\D/g, "");
    if (digits.length !== 6) {
      setErrorText(t("agent.code.label"));
      return;
    }
    setErrorText("");
    setIsSubmitting(true);
    try {
      await confirmAgentDelivery(deliveryId, digits);
      toast.success(t("agent.delivered.title"));
      onDelivered();
    } catch (error) {
      if (error.code === "DELIVERY_CODE_LOCKED") {
        onLocked();
        setCode("");
        setErrorText(t("agent.errors.DELIVERY_CODE_LOCKED"));
      } else if (error.code === "INVALID_DELIVERY_CODE") {
        setCode("");
        setErrorText(t("agent.errors.INVALID_DELIVERY_CODE"));
      } else if (error.code === "INVALID_STATUS_TRANSITION") {
        toast.error(t("agent.errors.INVALID_STATUS_TRANSITION"));
        if (onRefresh) onRefresh();
      } else {
        setErrorText(getErrorText(error.code, t, "agent.errors."));
      }
    }
    setIsSubmitting(false);
  }

  return (
    <form onSubmit={handleFormSubmit} className="card space-y-3">
      {isLocked ? (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-danger dark:bg-[#4a1f24] dark:text-[#ff8a80]">
          {t("agent.code.locked")}
        </p>
      ) : null}
      <label htmlFor="delivery-code" className="label text-sm">{t("agent.code.label")}</label>
      <input
        id="delivery-code"
        dir="ltr"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        disabled={isLocked || isSubmitting}
        value={code}
        aria-invalid={errorText ? "true" : undefined}
        onChange={(event) => {
          setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
          setErrorText("");
        }}
        placeholder="000000"
        className="input text-center font-mono text-3xl tracking-[0.4em]"
      />
      {errorText ? <p role="alert" className="field-error">{errorText}</p> : null}
      <button type="submit" disabled={isLocked || isSubmitting || code.length !== 6} className="btn-primary min-h-[52px] w-full text-base">
        {isSubmitting ? t("agent.code.confirming") : t("agent.code.confirm")}
      </button>
    </form>
  );
}
