// DeliveryPanel.jsx: modal showing full details of one delivery for an admin, with an Assign button.
// Used only by src/pages/admin/Deliveries.jsx.
import { useEffect, useState } from "react";
import { getAdminDelivery } from "../../../api/adminDeliveries";
import ErrorMessage from "../../../components/ErrorMessage";
import Modal from "../../../components/Modal";
import Spinner from "../../../components/Spinner";
import StatusBadge from "../../../components/StatusBadge";
import { useLanguage } from "../../../context/LanguageContext";
import { formatDateTime } from "../../../utils/format";

const assignableStatuses = ["PENDING_ASSIGNMENT", "ASSIGNED", "FAILED_ATTEMPT"];

export default function DeliveryPanel({ deliveryId, governorates, onClose, onAssign }) {
  const { language, t, localize } = useLanguage();
  const [delivery, setDelivery] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState("");

  async function loadDelivery() {
    if (!deliveryId) return;
    setIsLoading(true);
    setErrorCode("");
    try {
      const result = await getAdminDelivery(deliveryId);
      setDelivery(result.data);
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    loadDelivery();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deliveryId]);

  function getGovName(code) {
    const found = governorates.find((item) => item.code === code);
    return found ? localize(found.name) : code || "";
  }

  const address = delivery && (delivery.address || delivery.deliveryAddress);
  const canAssign = Boolean(delivery && assignableStatuses.includes(delivery.status));

  const footer = (
    <>
      <button type="button" className="btn-secondary btn-sm" onClick={onClose}>{t("buttons.close")}</button>
      {canAssign ? (
        <button type="button" className="btn-primary btn-sm" onClick={() => onAssign(delivery)}>
          {delivery.agent ? t("adminDeliveries.assign.reassign") : t("adminDeliveries.assign.assign")}
        </button>
      ) : null}
    </>
  );

  return (
    <Modal isOpen={Boolean(deliveryId)} onClose={onClose} title={delivery ? delivery.applicationNumber : t("adminDeliveries.panel.title")} footer={footer}>
      {isLoading ? <Spinner /> : null}
      {errorCode ? <ErrorMessage code={errorCode} onRetry={loadDelivery} /> : null}
      {!isLoading && !errorCode && delivery ? (
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="font-bold">{localize(delivery.service ? delivery.service.name : delivery.serviceName)}</span>
            <StatusBadge kind="delivery" value={delivery.status} />
          </div>
          <p><strong>{t("adminDeliveries.columns.recipient")}:</strong> {delivery.recipientName}</p>
          {address ? (
            <div className="space-y-1">
              <p><strong>{t("adminDeliveries.columns.location")}:</strong> {getGovName(address.governorate)} · {address.city}, {address.addressLine} (<span dir="ltr">{address.phone}</span>)</p>
              {address.notes ? <p className="text-xs text-muted">{address.notes}</p> : null}
            </div>
          ) : null}
          <p><strong>{t("adminDeliveries.columns.agent")}:</strong> {delivery.agent ? delivery.agent.fullName : t("adminDeliveries.unassigned")}</p>
          {delivery.assignedAt ? <p><strong>{t("adminDeliveries.columns.assignedAt")}:</strong> {formatDateTime(delivery.assignedAt, language)}</p> : null}
          <p><strong>{t("adminDeliveries.columns.attempts")}:</strong> {delivery.attempts}</p>
          {delivery.deliveredAt ? <p><strong>{t("status.DELIVERED")}:</strong> {formatDateTime(delivery.deliveredAt, language)}</p> : null}
          {delivery.lastFailure ? (
            <div className="rounded-xl bg-red-50 p-3 text-danger dark:bg-[#4a1f24] dark:text-[#ff8a80]">
              <p className="font-semibold">{t("adminDeliveries.reasons." + delivery.lastFailure.reasonCode)}</p>
              {delivery.lastFailure.reason || delivery.lastFailure.note ? <p>{delivery.lastFailure.reason || delivery.lastFailure.note}</p> : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </Modal>
  );
}
