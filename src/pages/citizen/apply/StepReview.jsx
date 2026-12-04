// StepReview.jsx: Step 4 of the Apply wizard — summary cards, demo payment, discard draft and submit.
// Used by src/pages/citizen/Apply.jsx.
import { useState } from "react";
import ConfirmDialog from "../../../components/ConfirmDialog";
import StatusBadge from "../../../components/StatusBadge";
import { useLanguage } from "../../../context/LanguageContext";
import { formatDateTime, formatMoney } from "../../../utils/format";

export default function StepReview({ service, application, governorates, busyAction, paymentNotEnabled, onEditStep, onPay, onSubmit }) {
  const { language, t, localize } = useLanguage();
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);
  const isBusy = Boolean(busyAction);

  const fields = (service.formSchema && service.formSchema.fields) || [];
  const requirements = service.requiredDocuments || [];
  const answers = application.data || {};
  const address = application.deliveryAddress;
  const payment = application.payment;

  function getGovName(code) {
    const found = governorates.find((item) => item.code === code);
    return found ? localize(found.name) : code;
  }

  function formatAnswer(field) {
    const value = answers[field.key];
    if (field.type === "CHECKBOX") return value ? t("apply.review.yes") : t("apply.review.no");
    if (value === undefined || value === null || value === "") return t("apply.review.emptyValue");
    if (field.type === "SELECT" && Array.isArray(field.options)) {
      const match = field.options.find((opt) => opt.value === value);
      return match ? localize(match.label) : String(value);
    }
    return String(value);
  }

  return (
    <div className="space-y-4">
      <section className="card space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{t("apply.review.sections.details")}</h2>
          <button type="button" onClick={() => onEditStep(1)} className="link text-xs">{t("apply.review.edit")}</button>
        </div>
        {fields.length === 0 ? <p className="text-sm text-muted">{t("apply.form.noFields")}</p> : (
          <dl className="divide-y divide-line text-sm dark:divide-[#2f3670]">
            {fields.map((field) => (
              <div key={field.key} className="grid gap-1 py-2 sm:grid-cols-3">
                <dt className="text-muted">{localize(field.label)}</dt>
                <dd className="font-semibold sm:col-span-2">{formatAnswer(field)}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <section className="card space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{t("apply.review.sections.documents")}</h2>
          <button type="button" onClick={() => onEditStep(2)} className="link text-xs">{t("apply.review.edit")}</button>
        </div>
        {requirements.length === 0 ? <p className="text-sm text-muted">{t("apply.documents.empty")}</p> : (
          <ul className="space-y-1.5 text-sm">
            {requirements.map((req) => {
              const uploaded = application.attachments.find((item) => item.requirementKey === req.key);
              return (
                <li key={req.key} className="flex flex-wrap justify-between gap-2">
                  <span>{localize(req.label)}</span>
                  {uploaded ? (
                    <span className="font-semibold text-success" dir="auto">{uploaded.originalName || uploaded.fileName}</span>
                  ) : req.required ? (
                    <span className="font-semibold text-danger">{t("apply.review.missingDocument")}</span>
                  ) : <span className="text-muted">{t("apply.review.emptyValue")}</span>}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{t("apply.review.sections.delivery")}</h2>
          <button type="button" onClick={() => onEditStep(3)} className="link text-xs">{t("apply.review.edit")}</button>
        </div>
        {address && address.governorate ? (
          <div className="space-y-1 text-sm">
            <p>{getGovName(address.governorate)} · {address.city}<br />{address.addressLine}<br /><span dir="ltr">{address.phone}</span></p>
            {address.notes ? <p className="text-xs text-muted">{address.notes}</p> : null}
          </div>
        ) : <p className="text-sm text-muted">{t("apply.review.noAddress")}</p>}
      </section>

      <section id="payment-section" tabIndex={-1} className="card space-y-3 focus:outline-none focus:ring-2 focus:ring-blue">
        <h2 className="text-lg font-bold">{t("apply.review.sections.payment")}</h2>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>{t("apply.review.feeLabel")}: <strong>{payment.status === "NOT_REQUIRED" ? t("apply.review.noFee") : formatMoney(payment.amount, language)}</strong></span>
          <StatusBadge kind="payment" value={payment.status} />
        </div>
        {payment.reference ? <p className="text-xs text-muted">{t("apply.review.paymentReference").replace("{ref}", payment.reference)}</p> : null}
        {payment.paidAt ? <p className="text-xs text-muted">{t("apply.review.paymentDate").replace("{date}", formatDateTime(payment.paidAt, language))}</p> : null}
        {paymentNotEnabled ? (
          <p role="alert" className="rounded-xl bg-amber-100 p-2.5 text-xs font-semibold text-warning dark:bg-[#3d3010] dark:text-[#f0c36a]">
            {t("apply.review.paymentNotEnabled")}
          </p>
        ) : null}
        {payment.status === "UNPAID" ? (
          <div className="space-y-2">
            <p className="text-xs text-muted">{t("apply.review.paymentDemoHint")}</p>
            <button type="button" onClick={onPay} disabled={isBusy} className="btn-navy btn-sm">
              {busyAction === "PAY" ? t("apply.review.paying") : t("apply.review.payDemo")}
            </button>
          </div>
        ) : null}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button type="button" onClick={() => setIsDiscardOpen(true)} disabled={isBusy} className="btn-danger btn-sm">{t("apply.review.discardDraft")}</button>
        <button type="button" onClick={() => onSubmit("SUBMIT")} disabled={isBusy} className="btn-primary">
          {busyAction === "SUBMIT" ? t("apply.review.submitting") : t("apply.review.submit")}
        </button>
      </div>

      <ConfirmDialog
        isOpen={isDiscardOpen}
        onClose={() => setIsDiscardOpen(false)}
        onConfirm={() => { setIsDiscardOpen(false); onSubmit("DISCARD"); }}
        isLoading={busyAction === "DISCARD"}
        confirmLabel={t("apply.review.discardConfirm")}
        title={t("apply.review.discardTitle")}
        message={t("apply.review.discardMessage")}
      />
    </div>
  );
}
