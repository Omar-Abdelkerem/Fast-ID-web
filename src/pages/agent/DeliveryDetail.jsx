// DeliveryDetail.jsx: agent delivery execution screen (/agent/deliveries/:deliveryId).
// Lets the agent call the recipient, start delivery, enter the 6-digit code or report a failure.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getAgentDelivery, startAgentDelivery } from "../../api/agentDeliveries";
import { getGovernorates } from "../../api/reference";
import ErrorMessage from "../../components/ErrorMessage";
import Spinner from "../../components/Spinner";
import StatusBadge from "../../components/StatusBadge";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { formatDateTime } from "../../utils/format";
import { getErrorText } from "../../utils/validators";
import CodeEntry from "./deliveryDetail/CodeEntry";
import FailForm from "./deliveryDetail/FailForm";

export default function DeliveryDetail() {
  const { deliveryId } = useParams();
  const { language, t, localize } = useLanguage();
  const toast = useToast();

  const [delivery, setDelivery] = useState(null);
  const [governorates, setGovernorates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState("");
  const [isStarting, setIsStarting] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [isJustDelivered, setIsJustDelivered] = useState(false);

  async function loadDelivery() {
    setIsLoading(true);
    setErrorCode("");
    try {
      const result = await getAgentDelivery(deliveryId);
      setDelivery(result.data);
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    getGovernorates().then((res) => setGovernorates(res.data || [])).catch(() => {});
    loadDelivery();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deliveryId]);

  async function handleStartClick() {
    setIsStarting(true);
    try {
      await startAgentDelivery(deliveryId);
      toast.success(t("agent.start.success"));
      await loadDelivery();
    } catch (error) {
      toast.error(getErrorText(error.code, t, "agent.errors."));
      await loadDelivery();
    }
    setIsStarting(false);
  }

  function getGovName(code) {
    const found = governorates.find((item) => item.code === code);
    return found ? localize(found.name) : code || "";
  }

  const backLink = <Link to="/agent/deliveries" className="btn-secondary min-h-[48px] w-full">{t("agent.detail.back")}</Link>;

  if (isLoading) return <Spinner />;
  if (errorCode === "DELIVERY_NOT_FOUND") {
    return <div className="card space-y-3 py-8 text-center"><p className="font-bold">{t("agent.errors.DELIVERY_NOT_FOUND")}</p>{backLink}</div>;
  }
  if (errorCode) return <ErrorMessage code={errorCode} onRetry={loadDelivery} />;

  if (isJustDelivered) {
    return (
      <div className="card space-y-4 py-8 text-center" role="status">
        <span className="material-icons text-5xl text-success" aria-hidden="true">check_circle</span>
        <h1 className="text-xl font-bold text-success">{t("agent.delivered.title")}</h1>
        <p className="text-sm text-muted">{delivery.applicationNumber}</p>
        {backLink}
      </div>
    );
  }

  const address = delivery.address || delivery.deliveryAddress || {};

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="page-title">{delivery.recipientName}</h1>
          <p dir="ltr" className="text-start text-xs text-muted">{delivery.applicationNumber}</p>
        </div>
        <StatusBadge kind="delivery" value={delivery.status} />
      </div>

      <section className="card space-y-3 text-sm">
        <dl className="grid grid-cols-2 gap-2">
          <dt className="text-muted">{t("agent.detail.service")}</dt><dd>{localize(delivery.service ? delivery.service.name : delivery.serviceName)}</dd>
          <dt className="text-muted">{t("agent.detail.address")}</dt><dd>{getGovName(address.governorate)} · {address.city}<br />{address.addressLine}</dd>
          <dt className="text-muted">{t("agent.detail.notes")}</dt><dd>{address.notes || "—"}</dd>
          <dt className="text-muted">{t("agent.detail.attempts")}</dt><dd>{delivery.attempts}</dd>
        </dl>
        {delivery.lastFailure ? (
          <div className="rounded-lg bg-red-50 p-2 dark:bg-[#4a1f24]">
            <p className="font-semibold text-danger dark:text-[#ff8a80]">{t("agent.detail.lastFailure")}</p>
            <p>{t("agent.reasons." + delivery.lastFailure.reasonCode)}</p>
            {delivery.lastFailure.reason ? <p className="text-xs">{delivery.lastFailure.reason}</p> : null}
            {delivery.lastFailure.at ? <p className="text-xs text-muted">{formatDateTime(delivery.lastFailure.at, language)}</p> : null}
          </div>
        ) : null}
        {address.phone ? (
          <a href={"tel:" + address.phone} className="btn-secondary min-h-[48px] w-full">
            <span className="material-icons text-[18px]" aria-hidden="true">call</span>
            {t("agent.detail.call")} <span dir="ltr">{address.phone}</span>
          </a>
        ) : null}
      </section>

      {delivery.status === "ASSIGNED" ? (
        <button type="button" className="btn-primary min-h-[56px] w-full text-base" disabled={isStarting} onClick={handleStartClick}>
          {isStarting ? t("agent.start.starting") : t("agent.start.button")}
        </button>
      ) : null}

      {delivery.status === "OUT_FOR_DELIVERY" ? (
        <>
          <CodeEntry deliveryId={deliveryId} isLocked={isLocked} onLocked={() => setIsLocked(true)} onDelivered={() => setIsJustDelivered(true)} onRefresh={loadDelivery} />
          <FailForm deliveryId={deliveryId} isEmphasised={isLocked} onDone={() => { setIsLocked(false); loadDelivery(); }} />
        </>
      ) : null}

      {delivery.status === "FAILED_ATTEMPT" ? <p className="card text-center text-sm font-semibold">{t("agent.detail.waitingReassign")}</p> : null}
      {delivery.status === "DELIVERED" ? <p className="card text-center text-sm font-semibold text-success">{t("agent.delivered.summary")}</p> : null}
      {backLink}
    </div>
  );
}
