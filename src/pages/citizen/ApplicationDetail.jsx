// ApplicationDetail.jsx: full tracking page for one citizen application (/applications/:applicationId).
// Polls every 30s while the status is still moving and allows cancelling SUBMITTED applications.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { cancelApplication, downloadAttachment, getApplication } from "../../api/applications";
import { getService } from "../../api/services";
import EmptyState from "../../components/EmptyState";
import ErrorMessage from "../../components/ErrorMessage";
import Spinner from "../../components/Spinner";
import StatusBadge from "../../components/StatusBadge";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { openFile } from "../../utils/download";
import { formatDate, formatDateTime } from "../../utils/format";
import { getErrorText } from "../../utils/validators";
import CancelApplicationModal from "./applicationDetail/CancelApplicationModal";
import DeliveryTrackingCard from "./applicationDetail/DeliveryTrackingCard";
import StatusTimeline from "./applicationDetail/StatusTimeline";
import SubmittedSummary from "./applicationDetail/SubmittedSummary";

const liveStatuses = ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "OUT_FOR_DELIVERY"];

export default function ApplicationDetail() {
  const { applicationId } = useParams();
  const { language, t, localize } = useLanguage();
  const toast = useToast();

  const [application, setApplication] = useState(null);
  const [service, setService] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState("");
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isOpeningFile, setIsOpeningFile] = useState(false);

  async function loadApplication(showSpinner) {
    if (showSpinner) setIsLoading(true);
    setErrorCode("");
    try {
      const result = await getApplication(applicationId);
      setApplication(result.data);
      if (result.data.status !== "DRAFT") {
        getService(result.data.service.id).then((res) => setService(res.data)).catch(() => {});
      }
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    loadApplication(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicationId]);

  // Refresh every 30s while the application is still active, and when a live notification arrives.
  const isLive = Boolean(application && liveStatuses.includes(application.status));
  useEffect(() => {
    const handleNotify = () => loadApplication(false);
    window.addEventListener("fastid:notifications-changed", handleNotify);
    const timerId = isLive ? setInterval(() => loadApplication(false), 30000) : null;
    return () => {
      window.removeEventListener("fastid:notifications-changed", handleNotify);
      if (timerId) clearInterval(timerId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicationId, isLive]);

  async function handleConfirmCancel(reason) {
    setIsCancelling(true);
    try {
      await cancelApplication(applicationId, reason);
      toast.success(t("applications.cancel.success"));
      setIsCancelOpen(false);
      await loadApplication(false);
    } catch (error) {
      if (error.code === "INVALID_STATUS_TRANSITION") {
        toast.error(t("applications.cancel.tooLate"));
        setIsCancelOpen(false);
        await loadApplication(false);
      } else {
        toast.error(getErrorText(error.code, t, "applications.errors."));
      }
    }
    setIsCancelling(false);
  }

  async function handleOpenAttachment(attachment) {
    setIsOpeningFile(true);
    try {
      const response = await downloadAttachment(applicationId, attachment.id);
      openFile(response);
    } catch (error) {
      toast.error(getErrorText(error.code, t, "applications.errors."));
    }
    setIsOpeningFile(false);
  }

  if (isLoading) return <Spinner />;
  if (errorCode === "APPLICATION_NOT_FOUND") {
    return <EmptyState title={t("applications.detail.notFoundTitle")} text={t("applications.detail.notFoundText")} action={<Link to="/applications" className="btn-primary">{t("applications.detail.back")}</Link>} />;
  }
  if (errorCode) return <ErrorMessage code={errorCode} onRetry={() => loadApplication(true)} />;

  const decision = application.decision;
  const backLink = <Link to="/applications" className="link text-sm">{t("applications.detail.back")}</Link>;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {backLink}
      <header className="card">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><h1 className="page-title">{localize(application.service.name)}</h1><p dir="ltr" className="text-start text-sm text-muted">{application.applicationNumber}</p></div>
          <StatusBadge kind="application" value={application.status} />
        </div>
        <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-1 text-sm">
          {application.submittedAt ? <div><dt className="text-muted">{t("applications.fields.submittedAt")}</dt><dd className="font-semibold">{formatDateTime(application.submittedAt, language)}</dd></div> : null}
          {application.dueAt ? <div><dt className="text-muted">{t("applications.fields.dueAt")}</dt><dd className="font-semibold">{formatDate(application.dueAt, language)}</dd></div> : null}
        </dl>
        {application.isOverdue ? <p role="note" className="mt-3 rounded-xl bg-amber-100 p-2 text-sm text-warning dark:bg-[#3d3010] dark:text-[#f0c36a]">{t("applications.detail.overdueNote")}</p> : null}
        {application.status === "DRAFT" ? <Link to={"/apply/" + application.service.id} className="btn-primary mt-4">{t("applications.detail.continue")}</Link> : null}
        {application.status === "SUBMITTED" ? <button type="button" className="btn-danger mt-4" onClick={() => setIsCancelOpen(true)}>{t("applications.cancel.button")}</button> : null}
      </header>

      {application.status !== "DRAFT" ? <section className="card"><h2 className="mb-3 text-lg font-bold">{t("applications.timeline.title")}</h2><StatusTimeline application={application} /></section> : null}

      {decision && decision.outcome === "REJECTED" ? (
        <section role="alert" className="card border-danger bg-red-50 dark:bg-[#4a1f24]">
          <h2 className="mb-1 text-lg font-bold text-danger dark:text-[#ff8a80]">{t("applications.decision.rejectedTitle")}</h2>
          {decision.reasonCode ? <p className="text-sm font-semibold">{t("applications.reasons." + decision.reasonCode)}</p> : null}
          {decision.reason ? <p className="mt-1">{decision.reason}</p> : null}
          <Link to={"/apply/" + application.service.id} className="btn-primary mt-3">{t("applications.decision.applyAgain")}</Link>
        </section>
      ) : null}

      {decision && decision.outcome === "APPROVED" && application.credential ? (
        <section className="card">
          <h2 className="mb-2 text-lg font-bold">{t("applications.decision.approvedTitle")}</h2>
          <p className="text-sm">{t("applications.decision.credential")}: <span dir="ltr" className="font-mono font-semibold">{application.credential.number}</span> <StatusBadge kind="credential" value={application.credential.status} /></p>
          <Link to="/credentials" className="link mt-2 inline-block text-sm">{t("applications.decision.viewCredentials")}</Link>
        </section>
      ) : null}

      {application.delivery ? <DeliveryTrackingCard delivery={application.delivery} /> : null}
      {application.status !== "DRAFT" ? <SubmittedSummary application={application} service={service} onOpenAttachment={handleOpenAttachment} isOpeningFile={isOpeningFile} /> : null}
      <CancelApplicationModal isOpen={isCancelOpen} onClose={() => setIsCancelOpen(false)} onConfirm={handleConfirmCancel} isSubmitting={isCancelling} />
    </div>
  );
}
