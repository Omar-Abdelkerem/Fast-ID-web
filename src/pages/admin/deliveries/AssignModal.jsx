// AssignModal.jsx: modal to assign (or reassign) an active delivery agent to a delivery.
// Used only by src/pages/admin/Deliveries.jsx.
import { useState } from "react";
import { assignAdminDelivery } from "../../../api/adminDeliveries";
import Modal from "../../../components/Modal";
import { useLanguage } from "../../../context/LanguageContext";
import { useToast } from "../../../context/ToastContext";
import { getErrorText } from "../../../utils/validators";

export default function AssignModal({ delivery, agents, onClose, onAssigned }) {
  const { t } = useLanguage();
  const toast = useToast();
  const [agentId, setAgentId] = useState((delivery && delivery.agent && delivery.agent.id) || "");
  const [isSaving, setIsSaving] = useState(false);

  async function handleConfirmClick() {
    if (!agentId || !delivery) return;
    setIsSaving(true);
    try {
      await assignAdminDelivery(delivery.id, agentId);
      toast.success(t("adminDeliveries.assign.success"));
      onAssigned();
    } catch (error) {
      toast.error(getErrorText(error.code, t, "adminDeliveries.errors."));
      if (error.code === "INVALID_STATUS_TRANSITION") onAssigned();
    }
    setIsSaving(false);
  }

  const footer = (
    <>
      <button type="button" className="btn-secondary btn-sm" onClick={onClose} disabled={isSaving}>{t("buttons.cancel")}</button>
      <button type="button" className="btn-primary btn-sm" onClick={handleConfirmClick} disabled={!agentId || isSaving}>
        {isSaving ? t("loading") : t("buttons.confirm")}
      </button>
    </>
  );

  return (
    <Modal isOpen={Boolean(delivery)} onClose={onClose} title={t("adminDeliveries.assign.title")} footer={footer} size="sm">
      <div className="space-y-3">
        <p className="text-sm text-muted">{delivery ? delivery.applicationNumber : ""}</p>
        <div>
          <label htmlFor="assign-agent" className="label">{t("adminDeliveries.columns.agent")}</label>
          <select id="assign-agent" className="select" value={agentId} onChange={(event) => setAgentId(event.target.value)}>
            <option value="">{t("adminDeliveries.assign.pick")}</option>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>{agent.fullName} ({agent.governorate || "—"})</option>
            ))}
          </select>
        </div>
      </div>
    </Modal>
  );
}
