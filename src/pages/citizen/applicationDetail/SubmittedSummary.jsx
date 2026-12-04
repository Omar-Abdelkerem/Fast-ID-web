// SubmittedSummary.jsx: displays submitted answers, delivery address, payment info and attachments.
// Used by ApplicationDetail.jsx for non-draft applications.
import StatusBadge from "../../../components/StatusBadge";
import { useLanguage } from "../../../context/LanguageContext";
import { formatDateTime, formatMoney } from "../../../utils/format";

export default function SubmittedSummary({ application, service, onOpenAttachment, isOpeningFile }) {
  const { language, t, localize } = useLanguage();
  const answers = application.data || {};
  const fields = (service && service.formSchema && service.formSchema.fields) || [];
  const address = application.deliveryAddress;
  const payment = application.payment;
  const entries = Object.entries(answers);

  function getFieldLabel(key) {
    const found = fields.find((field) => field.key === key);
    return found ? localize(found.label) : key;
  }

  return (
    <div className="space-y-4">
      <section className="card">
        <h2 className="mb-2 text-lg font-bold">{t("applications.answers.title")}</h2>
        {entries.length === 0 ? (
          <p className="text-sm text-muted">{t("applications.answers.none")}</p>
        ) : (
          <dl className="divide-y divide-line text-sm dark:divide-[#2f3670]">
            {entries.map(([key, value]) => (
              <div key={key} className="grid gap-1 py-2 sm:grid-cols-3">
                <dt className="text-muted">{getFieldLabel(key)}</dt>
                <dd className="font-semibold sm:col-span-2">{typeof value === "boolean" ? (value ? t("applications.answers.yes") : t("applications.answers.no")) : String(value || "—")}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <section className="card grid gap-4 sm:grid-cols-2">
        <div>
          <h2 className="mb-2 text-lg font-bold">{t("applications.address.title")}</h2>
          {address ? (
            <p className="text-sm">
              {address.governorate} · {address.city}<br />
              {address.addressLine}<br />
              <span dir="ltr">{address.phone}</span>
              {address.notes ? <><br />{address.notes}</> : null}
            </p>
          ) : <p className="text-sm text-muted">—</p>}
        </div>
        <div>
          <h2 className="mb-2 text-lg font-bold">{t("applications.payment.title")}</h2>
          <p className="text-sm">
            {formatMoney(payment.amount, language)} <StatusBadge kind="payment" value={payment.status} />
          </p>
          {payment.reference ? <p className="text-xs text-muted">{t("applications.payment.reference")}: <span dir="ltr">{payment.reference}</span></p> : null}
          {payment.paidAt ? <p className="text-xs text-muted">{t("applications.payment.paidAt")}: {formatDateTime(payment.paidAt, language)}</p> : null}
        </div>
      </section>

      <section className="card">
        <h2 className="mb-2 text-lg font-bold">{t("applications.attachments.title")}</h2>
        {application.attachments.length === 0 ? (
          <p className="text-sm text-muted">{t("applications.attachments.none")}</p>
        ) : (
          <ul className="divide-y divide-line dark:divide-[#2f3670]">
            {application.attachments.map((attachment) => (
              <li key={attachment.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span>
                  <span className="font-semibold" dir="auto">{attachment.originalName || attachment.fileName}</span>
                  <span className="text-muted"> · {attachment.mimeType} · {Math.max(1, Math.round(attachment.sizeBytes / 1024))} KB</span>
                </span>
                <button type="button" className="btn-secondary btn-sm" disabled={isOpeningFile} onClick={() => onOpenAttachment(attachment)}>
                  {t("applications.attachments.open")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
