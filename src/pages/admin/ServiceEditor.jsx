// ServiceEditor.jsx: create (/admin/services/new) or edit (/admin/services/:serviceId) a service draft.
// Supports saving, publishing, unpublishing, deleting and viewing published versions.
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createAdminService, deleteAdminService, getAdminService, publishAdminService, unpublishAdminService, updateAdminService } from "../../api/adminServices";
import ConfirmDialog from "../../components/ConfirmDialog";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import Spinner from "../../components/Spinner";
import StatusBadge from "../../components/StatusBadge";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { getErrorText, getServerFieldErrors } from "../../utils/validators";
import BasicsSection from "./serviceEditor/BasicsSection";
import DocumentsSection from "./serviceEditor/DocumentsSection";
import FieldsSection from "./serviceEditor/FieldsSection";
import { createEmptyServiceForm, formToServicePayload, serviceToForm, validateServiceForm } from "./serviceEditor/serviceValidation";
import VersionsDrawer from "./serviceEditor/VersionsDrawer";

export default function ServiceEditor() {
  const { serviceId } = useParams();
  const isNew = !serviceId;
  const { t, localize } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();

  const [service, setService] = useState(null);
  const [form, setForm] = useState(createEmptyServiceForm());
  const [savedSnapshot, setSavedSnapshot] = useState(JSON.stringify(createEmptyServiceForm()));
  const [errors, setErrors] = useState({});
  const [serverProblems, setServerProblems] = useState([]);
  const [isLoading, setIsLoading] = useState(!isNew);
  const [isSaving, setIsSaving] = useState(false);
  const [errorCode, setErrorCode] = useState("");
  const [isVersionsOpen, setIsVersionsOpen] = useState(false);
  const [confirmType, setConfirmType] = useState("");

  const isDirty = JSON.stringify(form) !== savedSnapshot;

  async function loadService() {
    if (isNew) return;
    setIsLoading(true);
    setErrorCode("");
    try {
      const result = await getAdminService(serviceId);
      const loaded = serviceToForm(result.data);
      setService(result.data);
      setForm(loaded);
      setSavedSnapshot(JSON.stringify(loaded));
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    loadService();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId]);

  useEffect(() => {
    if (!isDirty) return undefined;
    function handleBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  async function handleFormSubmit(event) {
    event.preventDefault();
    setServerProblems([]);
    const found = validateServiceForm(form, isNew, t);
    if (Object.keys(found).length > 0) { setErrors(found); return; }
    setIsSaving(true);
    try {
      const payload = formToServicePayload(form, isNew);
      if (isNew) {
        const res = await createAdminService(payload);
        setSavedSnapshot(JSON.stringify(form));
        toast.success(t("adminServices.toast.created"));
        navigate("/admin/services/" + res.data.id, { replace: true });
      } else {
        const res = await updateAdminService(serviceId, payload);
        const updated = serviceToForm(res.data);
        setService(res.data);
        setForm(updated);
        setSavedSnapshot(JSON.stringify(updated));
        toast.success(t("adminServices.toast.saved"));
      }
    } catch (error) {
      const serverFields = getServerFieldErrors(error);
      const mapped = {};
      const problems = [];
      for (const [field, code] of Object.entries(serverFields)) {
        const text = getErrorText(code, t, "adminServices.errors.");
        mapped[field] = text;
        problems.push(field + ": " + text);
      }
      if (Object.keys(mapped).length > 0) setErrors(mapped);
      if (problems.length > 0) setServerProblems(problems);
      toast.error(getErrorText(error.code, t, "adminServices.errors."));
    }
    setIsSaving(false);
  }

  async function handleConfirmAction() {
    setIsSaving(true);
    try {
      if (confirmType === "publish") {
        const res = await publishAdminService(serviceId);
        setService(res.data);
      } else if (confirmType === "unpublish") {
        const res = await unpublishAdminService(serviceId);
        setService(res.data);
      } else if (confirmType === "delete") {
        await deleteAdminService(serviceId);
        toast.success(t("adminServices.toast.delete"));
        navigate("/admin/services", { replace: true });
        return;
      }
      toast.success(t("adminServices.toast." + confirmType));
      setConfirmType("");
    } catch (error) {
      toast.error(getErrorText(error.code, t, "adminServices.errors."));
      setConfirmType("");
    }
    setIsSaving(false);
  }

  if (isLoading) return <Spinner />;
  if (errorCode) return <ErrorMessage code={errorCode} onRetry={loadService} />;

  const title = isNew ? t("adminServices.editor.newTitle") : t("adminServices.editor.editTitle").replace("{id}", serviceId);
  const serviceName = service ? localize(service.draft.name) : title;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link to="/admin/services" className="link text-sm">{t("adminServices.editor.backToList")}</Link>
      <PageHeader
        title={title}
        actions={
          !isNew && service ? (
            <>
              <StatusBadge kind="service" value={service.availability} />
              {service.publishedVersion ? <button type="button" onClick={() => setIsVersionsOpen(true)} className="btn-secondary btn-sm">v{service.publishedVersion}</button> : null}
              <button type="button" disabled={isDirty || isSaving} title={isDirty ? t("adminServices.editor.saveFirst") : undefined} onClick={() => setConfirmType("publish")} className="btn-primary btn-sm">{t("adminServices.actions.publish")}</button>
              {service.availability === "PUBLISHED" ? <button type="button" disabled={isSaving} onClick={() => setConfirmType("unpublish")} className="btn-secondary btn-sm">{t("adminServices.actions.unpublish")}</button> : null}
              {service.availability === "DRAFT" ? <button type="button" disabled={isSaving} onClick={() => setConfirmType("delete")} className="btn-danger btn-sm">{t("adminServices.actions.delete")}</button> : null}
            </>
          ) : null
        }
      />

      {!isNew && isDirty ? (
        <p role="status" className="rounded-xl bg-amber-100 p-3 text-sm text-warning dark:bg-[#3d3010] dark:text-[#f0c36a]">
          {t("adminServices.editor.saveFirst")}
        </p>
      ) : null}

      {serverProblems.length > 0 ? (
        <div role="alert" className="card border-danger bg-red-50 text-sm text-danger dark:bg-[#4a1f24] dark:text-[#ff8a80]">
          <p className="font-bold">{t("adminServices.editor.serverProblems")}</p>
          <ul className="mt-1 list-disc ps-5">
            {serverProblems.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
      ) : null}

      <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
        <BasicsSection form={form} errors={errors} isNew={isNew} onChange={(key, value) => { setForm({ ...form, [key]: value }); setErrors({ ...errors, [key]: "" }); }} />
        <DocumentsSection documents={form.requiredDocuments} error={errors.documents} onChange={(list) => { setForm({ ...form, requiredDocuments: list }); setErrors({ ...errors, documents: "" }); }} />
        <FieldsSection fields={form.fields} error={errors.fields} onChange={(list) => { setForm({ ...form, fields: list }); setErrors({ ...errors, fields: "" }); }} />
        <div className="flex justify-end">
          <button type="submit" className="btn-primary" disabled={isSaving || (!isNew && !isDirty)}>
            {isSaving ? t("adminServices.editor.saving") : isNew ? t("adminServices.editor.create") : t("adminServices.editor.save")}
          </button>
        </div>
      </form>

      {!isNew && service ? <VersionsDrawer isOpen={isVersionsOpen} onClose={() => setIsVersionsOpen(false)} serviceId={serviceId} publishedVersion={service.publishedVersion} /> : null}
      <ConfirmDialog
        isOpen={Boolean(confirmType)}
        onClose={() => setConfirmType("")}
        onConfirm={handleConfirmAction}
        isLoading={isSaving}
        title={confirmType ? t("adminServices.confirm." + confirmType + ".title") : ""}
        message={confirmType ? t("adminServices.confirm." + confirmType + ".message").replace("{name}", serviceName) : ""}
      />
    </div>
  );
}
