// ServicesList.jsx: admin table of all services (/admin/services) with publish, unpublish and delete actions.
// Uses ConfirmDialog for publish/unpublish/delete confirmations.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { deleteAdminService, getAdminServices, publishAdminService, unpublishAdminService } from "../../api/adminServices";
import ConfirmDialog from "../../components/ConfirmDialog";
import EmptyState from "../../components/EmptyState";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import Spinner from "../../components/Spinner";
import StatusBadge from "../../components/StatusBadge";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { formatDate } from "../../utils/format";
import { getErrorText } from "../../utils/validators";

export default function ServicesList() {
  const { language, t, localize } = useLanguage();
  const toast = useToast();

  const [services, setServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState("");
  const [pendingAction, setPendingAction] = useState(null); // { service, type: "publish"|"unpublish"|"delete" }
  const [isRunning, setIsRunning] = useState(false);

  async function loadServices() {
    setIsLoading(true);
    setErrorCode("");
    try {
      const result = await getAdminServices();
      setServices(result.data || []);
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    loadServices();
  }, []);

  async function handleConfirmAction() {
    if (!pendingAction) return;
    const { service, type } = pendingAction;
    setIsRunning(true);
    try {
      if (type === "publish") await publishAdminService(service.id);
      else if (type === "unpublish") await unpublishAdminService(service.id);
      else await deleteAdminService(service.id);
      toast.success(t("adminServices.toast." + type));
      setPendingAction(null);
      await loadServices();
    } catch (error) {
      toast.error(getErrorText(error.code, t, "adminServices.errors."));
      setPendingAction(null);
      await loadServices();
    }
    setIsRunning(false);
  }

  return (
    <div>
      <PageHeader
        title={t("adminServices.list.title")}
        subtitle={t("adminServices.list.subtitle")}
        actions={<Link to="/admin/services/new" className="btn-primary">{t("adminServices.list.newService")}</Link>}
      />

      {isLoading ? <Spinner /> : null}
      {errorCode ? <ErrorMessage code={errorCode} onRetry={loadServices} /> : null}
      {!isLoading && !errorCode && services.length === 0 ? (
        <EmptyState
          title={t("adminServices.list.emptyTitle")}
          text={t("adminServices.list.emptyText")}
          action={<Link to="/admin/services/new" className="btn-primary">{t("adminServices.list.newService")}</Link>}
        />
      ) : null}

      {services.length > 0 ? (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead>
              <tr>
                <th>{t("adminServices.list.columns.id")}</th>
                <th>{t("adminServices.list.columns.name")}</th>
                <th>{t("adminServices.list.columns.category")}</th>
                <th>{t("adminServices.list.columns.availability")}</th>
                <th>{t("adminServices.list.columns.version")}</th>
                <th>{t("adminServices.list.columns.changes")}</th>
                <th>{t("adminServices.list.columns.updatedAt")}</th>
                <th>{t("adminServices.list.columns.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {services.map((service) => (
                <tr key={service.id}>
                  <td dir="ltr" className="font-mono text-xs">{service.id}</td>
                  <td className="font-semibold">{localize(service.draft.name)}</td>
                  <td>{t("adminServices.category." + service.draft.category)}</td>
                  <td><StatusBadge kind="service" value={service.availability} /></td>
                  <td>{service.publishedVersion ? "v" + service.publishedVersion : "—"}</td>
                  <td>{service.hasUnpublishedChanges ? <span className="font-semibold text-warning">{t("adminServices.list.hasChanges")}</span> : "—"}</td>
                  <td>{formatDate(service.updatedAt, language)}</td>
                  <td>
                    <div className="flex flex-wrap gap-2">
                      <Link to={"/admin/services/" + service.id} className="btn-secondary btn-sm">{t("adminServices.actions.edit")}</Link>
                      <button type="button" className="btn-primary btn-sm" onClick={() => setPendingAction({ service, type: "publish" })}>{t("adminServices.actions.publish")}</button>
                      <button type="button" className="btn-secondary btn-sm" disabled={service.availability !== "PUBLISHED"} onClick={() => setPendingAction({ service, type: "unpublish" })}>{t("adminServices.actions.unpublish")}</button>
                      <button type="button" className="btn-danger btn-sm" disabled={service.availability !== "DRAFT"} onClick={() => setPendingAction({ service, type: "delete" })}>{t("adminServices.actions.delete")}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <ConfirmDialog
        isOpen={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        onConfirm={handleConfirmAction}
        isLoading={isRunning}
        title={pendingAction ? t("adminServices.confirm." + pendingAction.type + ".title") : ""}
        message={pendingAction ? t("adminServices.confirm." + pendingAction.type + ".message").replace("{name}", localize(pendingAction.service.draft.name)) : ""}
      />
    </div>
  );
}
