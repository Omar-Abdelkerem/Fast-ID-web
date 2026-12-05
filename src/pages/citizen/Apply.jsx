// Apply.jsx: 4-step citizen application wizard (/apply/:serviceId).
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createDraftApplication, deleteDraftApplication, getApplication, getApplications, payApplicationMock, submitApplication, updateDraftApplication } from "../../api/applications";
import { getGovernorates } from "../../api/reference";
import { getService } from "../../api/services";
import EmptyState from "../../components/EmptyState";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import Spinner from "../../components/Spinner";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { getErrorText, normalizePhone } from "../../utils/validators";
import StepAddress from "./apply/StepAddress";
import StepDetails from "./apply/StepDetails";
import StepDocuments from "./apply/StepDocuments";
import StepReview from "./apply/StepReview";
import { buildAnswerPatch, isAddressEmpty, validateAddress, validateAnswers } from "./apply/validateStepDetails";
import WizardStepper from "./apply/WizardStepper";

const activeStatuses = "DRAFT,SUBMITTED,UNDER_REVIEW,APPROVED,OUT_FOR_DELIVERY";

export default function Apply() {
  const { serviceId } = useParams();
  const { user } = useAuth();
  const { t, localize } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();

  const [service, setService] = useState(null);
  const [application, setApplication] = useState(null);
  const [governorates, setGovernorates] = useState([]);
  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState({});
  const [address, setAddress] = useState({ governorate: "", city: "", addressLine: "", phone: "", notes: "" });
  const [errors, setErrors] = useState({});
  const [missingDocs, setMissingDocs] = useState([]);
  const [status, setStatus] = useState({ loading: true, saving: false, busyAction: "", errorCode: "" });

  function applyDraftToForm(draft) {
    setApplication(draft);
    setAnswers(draft.data || {});
    const saved = draft.deliveryAddress || {};
    setAddress({
      governorate: saved.governorate || "",
      city: saved.city || "",
      addressLine: saved.addressLine || "",
      phone: saved.phone || (user ? user.phone : "") || "",
      notes: saved.notes || "",
    });
  }

  async function loadWizard() {
    setStatus({ loading: true, saving: false, busyAction: "", errorCode: "" });
    try {
      const [serviceRes, govRes, activeRes] = await Promise.all([
        getService(serviceId),
        getGovernorates(),
        getApplications({ serviceId: serviceId, status: activeStatuses }),
      ]);
      setService(serviceRes.data);
      setGovernorates(govRes.data || []);
      const existing = (activeRes.data || [])[0];
      if (existing && existing.status !== "DRAFT") {
        navigate("/applications/" + existing.id, { replace: true });
        return;
      }
      const draftRes = existing ? await getApplication(existing.id) : await createDraftApplication(serviceId);
      applyDraftToForm(draftRes.data);
    } catch (error) {
      setStatus({ loading: false, saving: false, busyAction: "", errorCode: error.code || "UNKNOWN" });
      return;
    }
    setStatus({ loading: false, saving: false, busyAction: "", errorCode: "" });
  }

  useEffect(() => {
    loadWizard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId]);

  function showApiError(error) {
    toast.error(getErrorText(error.code, t, "apply.errors."));
  }

  async function saveCurrentStep(checkRequired, showToast, isBackward) {
    if (!application || (step !== 1 && step !== 3)) return true;
    if (step === 3 && isBackward && isAddressEmpty(address)) return true;
    const found = step === 1
      ? validateAnswers(service.formSchema.fields, answers, checkRequired, t)
      : validateAddress(address, checkRequired, t);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return false;
    }
    let payload = null;
    if (step === 1) {
      const patch = buildAnswerPatch(service.formSchema.fields, answers, application.data);
      if (Object.keys(patch).length === 0) {
        if (showToast) toast.success(t("apply.toasts.draftSaved"));
        return true;
      }
      payload = { data: patch };
    } else {
      payload = {
        deliveryAddress: {
          governorate: address.governorate,
          city: address.city.trim(),
          addressLine: address.addressLine.trim(),
          phone: address.phone ? normalizePhone(address.phone) : "",
          notes: address.notes.trim() || null,
        },
      };
    }
    setStatus((prev) => ({ ...prev, saving: true }));
    try {
      const res = await updateDraftApplication(application.id, payload);
      setApplication((prev) => ({ ...res.data, attachments: prev.attachments }));
      if (showToast) toast.success(t(step === 1 ? "apply.toasts.draftSaved" : "apply.delivery.toasts.saved"));
      setStatus((prev) => ({ ...prev, saving: false }));
      return true;
    } catch (error) {
      showApiError(error);
      setStatus((prev) => ({ ...prev, saving: false }));
      return false;
    }
  }

  async function handleGoToStep(nextStep) {
    if (status.saving || status.busyAction) return;
    if (await saveCurrentStep(nextStep === 4, false, nextStep < step)) {
      setErrors({});
      setStep(nextStep);
    }
  }

  async function handlePayClick() {
    setStatus((prev) => ({ ...prev, busyAction: "PAY" }));
    try {
      const res = await payApplicationMock(application.id);
      setApplication(res.data);
      toast.success(t("apply.review.toasts.paid"));
    } catch (error) {
      showApiError(error);
    }
    setStatus((prev) => ({ ...prev, busyAction: "" }));
  }

  async function handleReviewAction(action) {
    setStatus((prev) => ({ ...prev, busyAction: action }));
    if (action === "DISCARD") {
      try {
        await deleteDraftApplication(application.id);
        toast.success(t("apply.review.toasts.discarded"));
        navigate("/services", { replace: true });
        return;
      } catch (error) {
        showApiError(error);
        setStatus((prev) => ({ ...prev, busyAction: "" }));
        return;
      }
    }
    try {
      const res = await submitApplication(application.id);
      toast.success(t("apply.review.toasts.submitted"));
      navigate("/applications/" + res.data.id, { replace: true });
      return;
    } catch (error) {
      if (error.code === "MISSING_REQUIRED_DOCUMENTS" && error.details) {
        setMissingDocs(error.details.map((item) => item.field.replace("attachments.", "")));
        setStep(2);
      }
      showApiError(error);
    }
    setStatus((prev) => ({ ...prev, busyAction: "" }));
  }

  if (status.loading) return <Spinner />;
  if (status.errorCode === "SERVICE_NOT_FOUND") return <EmptyState title={t("apply.states.serviceNotFoundTitle")} text={t("apply.states.serviceNotFoundText")} action={<Link to="/services" className="btn-primary">{t("apply.actions.backToServices")}</Link>} />;
  if (status.errorCode === "SERVICE_NOT_AVAILABLE") return <EmptyState title={t("apply.states.serviceUnavailableTitle")} text={t("apply.states.serviceUnavailableText")} action={<Link to="/services" className="btn-primary">{t("apply.actions.backToServices")}</Link>} />;
  if (status.errorCode) return <ErrorMessage code={status.errorCode} onRetry={loadWizard} />;

  const isBusy = status.saving || Boolean(status.busyAction);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={localize(service.name)} subtitle={t("apply.title")} />
      <WizardStepper currentStep={step} onStepClick={handleGoToStep} disabled={isBusy} />
      {step === 1 ? <StepDetails fields={service.formSchema.fields} answers={answers} errors={errors} onChange={(key, value) => { setAnswers({ ...answers, [key]: value }); setErrors({ ...errors, [key]: "" }); }} onSaveDraft={() => saveCurrentStep(false, true, false)} isSaving={status.saving} /> : null}
      {step === 2 ? <StepDocuments applicationId={application.id} requirements={service.requiredDocuments} attachments={application.attachments} missingKeys={missingDocs} onAttachmentsChange={(updater) => setApplication((prev) => ({ ...prev, attachments: updater(prev.attachments || []) }))} /> : null}
      {step === 3 ? <StepAddress address={address} governorates={governorates} errors={errors} onChange={(key, value) => { setAddress({ ...address, [key]: value }); setErrors({ ...errors, [key]: "" }); }} onSaveAddress={() => saveCurrentStep(true, true, false)} isSaving={status.saving} /> : null}
      {step === 4 ? <StepReview service={service} application={application} governorates={governorates} busyAction={status.busyAction} onEditStep={handleGoToStep} onPay={handlePayClick} onSubmit={handleReviewAction} /> : null}
      <div className="mt-6 flex items-center justify-between">
        {step > 1 ? <button type="button" disabled={isBusy} onClick={() => handleGoToStep(step - 1)} className="btn-secondary">{t("apply.actions.previous")}</button> : <span />}
        {step < 4 ? <button type="button" disabled={isBusy} onClick={() => handleGoToStep(step + 1)} className="btn-primary">{t("apply.actions.next")}</button> : null}
      </div>
    </div>
  );
}
