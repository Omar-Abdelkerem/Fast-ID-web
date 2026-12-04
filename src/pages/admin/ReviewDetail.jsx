// ReviewDetail.jsx: full admin review screen for one application (/admin/applications/:applicationId).
// Lets admins start review, approve, reject, revoke an active credential and preview attachments.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { approveApplication, getAdminApplication, rejectApplication, revokeCredential, startApplicationReview } from "../../api/adminApplications";
import { getAdminServiceVersion } from "../../api/adminServices";
import { downloadAttachment } from "../../api/applications";
import EmptyState from "../../components/EmptyState";
import ErrorMessage from "../../components/ErrorMessage";
import Modal from "../../components/Modal";
import Spinner from "../../components/Spinner";
import StatusBadge from "../../components/StatusBadge";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { openFile } from "../../utils/download";
import { formatDate, formatDateTime } from "../../utils/format";
import { getErrorText } from "../../utils/validators";
import ApplicationSections from "./reviewDetail/ApplicationSections";
import { ApproveModal, RejectModal, RevokeModal } from "./reviewDetail/DecisionModals";

export default function ReviewDetail() {
  const { applicationId } = useParams();
  const { language, t, localize } = useLanguage();
  const toast = useToast();

  const [application, setApplication] = useState(null);
  const [fields, setFields] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState("");
  const [activeModal, setActiveModal] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [preview, setPreview] = useState(null);

  async function loadApplication(showSpinner) {
    if (showSpinner) setIsLoading(true);
    setErrorCode("");
    try {
      const result = await getAdminApplication(applicationId);
      setApplication(result.data);
      getAdminServiceVersion(result.data.service.id, result.data.serviceVersion)
        .then((res) => setFields((res.data.definition || res.data).formSchema.fields || []))
        .catch(() => {});
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    loadApplication(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicationId]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview.url);
    };
  }, [preview]);

  async function runAction(actionPromise, successKey) {
    setIsBusy(true);
    try {
      await actionPromise;
      toast.success(t(successKey));
      setActiveModal("");
      await loadApplication(false);
    } catch (error) {
      toast.error(error.code === "INVALID_STATUS_TRANSITION" ? t("adminReview.changedMeanwhile") : getErrorText(error.code, t, "adminReview.errors."));
      setActiveModal("");
      if (error.code === "INVALID_STATUS_TRANSITION" || error.code === "CREDENTIAL_NOT_ACTIVE") await loadApplication(false);
    }
    setIsBusy(false);
  }

  async function handlePreviewAttachment(attachment) {
    setIsBusy(true);
    try {
      const response = await downloadAttachment(applicationId, attachment.id);
      if (response.data.type && response.data.type.startsWith("image/")) {
        setPreview({ url: URL.createObjectURL(response.data), name: attachment.originalName || attachment.fileName });
      } else {
        openFile(response);
      }
    } catch (error) {
      toast.error(getErrorText(error.code, t, "adminReview.errors."));
    }
    setIsBusy(false);
  }

  if (isLoading) return <Spinner />;
  if (errorCode === "APPLICATION_NOT_FOUND") {
    return <EmptyState title={t("adminReview.detail.notFoundTitle")} text={t("adminReview.detail.notFoundText")} action={<Link to="/admin/applications" className="btn-primary">{t("adminReview.detail.back")}</Link>} />;
  }
  if (errorCode) return <ErrorMessage code={errorCode} onRetry={() => loadApplication(true)} />;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link to="/admin/applications" className="link text-sm">{t("adminReview.detail.back")}</Link>

      <header className="card">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 className="page-title">{application.applicationNumber}</h1>
            <p className="text-sm text-muted">{localize(application.service.name)} · {t("adminReview.detail.version").replace("{version}", application.serviceVersion)}</p>
          </div>
          <StatusBadge kind="application" value={application.status} />
        </div>
        <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-1 text-sm">
          <div><dt className="text-muted">{t("adminReview.columns.submitted")}</dt><dd className="font-semibold">{formatDateTime(application.submittedAt, language)}</dd></div>
          <div><dt className="text-muted">{t("adminReview.columns.due")}</dt><dd className="font-semibold">{formatDate(application.dueAt, language)}</dd></div>
        </dl>
        <div className="mt-4 flex flex-wrap gap-2">
          {application.status === "SUBMITTED" ? <button type="button" className="btn-primary" disabled={isBusy} onClick={() => runAction(startApplicationReview(applicationId), "adminReview.start.success")}>{t("adminReview.start.button")}</button> : null}
          {application.status === "UNDER_REVIEW" ? (
            <>
              <button type="button" className="btn-primary" disabled={isBusy} onClick={() => setActiveModal("approve")}>{t("adminReview.approve.button")}</button>
              <button type="button" className="btn-danger" disabled={isBusy} onClick={() => setActiveModal("reject")}>{t("adminReview.reject.button")}</button>
            </>
          ) : null}
          {application.credential && application.credential.status === "ACTIVE" ? (
            <button type="button" className="btn-danger" disabled={isBusy} onClick={() => setActiveModal("revoke")}>{t("adminReview.revoke.button")}</button>
          ) : null}
        </div>
      </header>

      <ApplicationSections application={application} fields={fields} onPreviewAttachment={handlePreviewAttachment} isPreviewing={isBusy} />

      <ApproveModal isOpen={activeModal === "approve"} onClose={() => setActiveModal("")} isBusy={isBusy} onSubmit={(note) => runAction(approveApplication(applicationId, note), "adminReview.approve.success")} />
      <RejectModal isOpen={activeModal === "reject"} onClose={() => setActiveModal("")} isBusy={isBusy} onSubmit={(code, reason) => runAction(rejectApplication(applicationId, code, reason), "adminReview.reject.success")} />
      <RevokeModal isOpen={activeModal === "revoke"} onClose={() => setActiveModal("")} isBusy={isBusy} onSubmit={(reason) => runAction(revokeCredential(application.credential.id, reason), "adminReview.revoke.success")} />

      <Modal isOpen={Boolean(preview)} onClose={() => setPreview(null)} title={preview ? preview.name : ""} size="lg">
        {preview ? <img src={preview.url} alt={preview.name} className="mx-auto max-h-[60vh] rounded-xl" /> : null}
      </Modal>
    </div>
  );
}
