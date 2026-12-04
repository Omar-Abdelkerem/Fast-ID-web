// ApplicationSections.jsx: read-only cards for citizen info, answers, address, payment, attachments, history and outcome.
// Used only by src/pages/admin/ReviewDetail.jsx.
import { Link } from "react-router-dom";
import StatusBadge from "../../../components/StatusBadge";
import { useLanguage } from "../../../context/LanguageContext";
import { formatDate, formatDateTime, formatMoney } from "../../../utils/format";

export default function ApplicationSections({ application, fields, onPreviewAttachment, isPreviewing }) {
  const { language, t, localize } = useLanguage();
  const { citizen, decision, credential, payment, deliveryAddress } = application;
  const delivery = application.deliveryRecord || application.delivery;

  function formatAnswer(key, value) {
    const field = fields.find((item) => item.key === key);
    if (!field) return String(value);
    if (field.type === "CHECKBOX") return value ? t("adminReview.yes") : t("adminReview.no");
    if (field.type === "DATE") return formatDate(value, language);
    if (field.type === "SELECT") {
      const opt = (field.options || []).find((item) => item.value === value);
      return opt ? localize(opt.label) : String(value);
    }
    return String(value);
  }

  return (
    <div className="space-y-4">
      <section className="card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">{t("adminReview.citizen.title")}</h2>
          <span className="badge bg-amber-100 text-warning dark:bg-[#3d3010] dark:text-[#f0c36a]">{t("adminReview.citizen.confidential")}</span>
        </div>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div><dt className="text-xs text-muted">{t("adminReview.citizen.fullName")}</dt><dd className="font-semibold">{citizen && citizen.fullName}</dd></div>
          <div><dt className="text-xs text-muted">{t("adminReview.citizen.nationalId")}</dt><dd className="font-mono font-semibold" dir="ltr">{citizen && citizen.nationalId}</dd></div>
          <div><dt className="text-xs text-muted">{t("adminReview.citizen.birthDate")}</dt><dd className="font-semibold">{citizen ? formatDate(citizen.birthDate, language) : "—"}</dd></div>
          <div><dt className="text-xs text-muted">{t("adminReview.citizen.gender")}</dt><dd className="font-semibold">{citizen && citizen.gender ? t("adminReview.gender." + citizen.gender) : "—"}</dd></div>
          <div><dt className="text-xs text-muted">{t("adminReview.citizen.email")}</dt><dd className="font-semibold" dir="ltr">{citizen && citizen.email}</dd></div>
          <div><dt className="text-xs text-muted">{t("adminReview.citizen.phone")}</dt><dd className="font-semibold" dir="ltr">{citizen && citizen.phone}</dd></div>
        </dl>
      </section>

      <section className="card">
        <h2 className="mb-3 text-lg font-bold">{t("adminReview.answers.title")}</h2>
        {Object.keys(application.data || {}).length === 0 ? <p className="text-sm text-muted">{t("adminReview.answers.none")}</p> : (
          <dl className="divide-y divide-line text-sm dark:divide-[#2f3670]">
            {Object.entries(application.data).map(([key, value]) => {
              const field = fields.find((item) => item.key === key);
              return (
                <div key={key} className="grid gap-1 py-2 sm:grid-cols-3">
                  <dt className="text-muted">{field ? localize(field.label) : key}</dt>
                  <dd className="font-semibold sm:col-span-2">{formatAnswer(key, value)}</dd>
                </div>
              );
            })}
          </dl>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card">
          <h2 className="mb-2 text-lg font-bold">{t("adminReview.address.title")}</h2>
          {deliveryAddress ? <p className="text-sm">{deliveryAddress.governorate} · {deliveryAddress.city}<br />{deliveryAddress.addressLine}<br /><span dir="ltr">{deliveryAddress.phone}</span></p> : <p className="text-sm text-muted">—</p>}
        </section>
        <section className="card">
          <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-bold">{t("adminReview.payment.title")}</h2><StatusBadge kind="payment" value={payment.status} /></div>
          <p className="text-sm font-semibold">{formatMoney(payment.amount, language)}</p>
          {payment.paidAt ? <p className="text-xs text-muted">{formatDateTime(payment.paidAt, language)}</p> : null}
        </section>
      </div>

      <section className="card">
        <h2 className="mb-2 text-lg font-bold">{t("adminReview.attachments.title")}</h2>
        {application.attachments.length === 0 ? <p className="text-sm text-muted">{t("adminReview.attachments.none")}</p> : (
          <ul className="divide-y divide-line dark:divide-[#2f3670]">
            {application.attachments.map((att) => (
              <li key={att.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span><span className="font-semibold" dir="auto">{att.originalName || att.fileName}</span><span className="text-muted"> · {att.requirementKey} · {att.mimeType}</span></span>
                <button type="button" className="btn-secondary btn-sm" disabled={isPreviewing} onClick={() => onPreviewAttachment(att)}>{t("adminReview.attachments.preview")}</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {decision ? (
        <section className="card">
          <h2 className="mb-2 text-lg font-bold">{t("adminReview.decision.title")}</h2>
          <p className="text-sm font-semibold">{t("adminReview.decision." + decision.outcome)} · {formatDateTime(decision.decidedAt, language)}</p>
          {decision.reason ? <p className="mt-1 text-sm">{decision.reason}</p> : null}
        </section>
      ) : null}

      {credential ? (
        <section className="card">
          <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-bold">{t("adminReview.credential.title")}</h2><StatusBadge kind="credential" value={credential.status} /></div>
          <p className="font-mono text-sm font-semibold" dir="ltr">{credential.number || credential.credentialNumber}</p>
        </section>
      ) : null}

      {delivery ? (
        <section className="card">
          <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-bold">{t("adminReview.delivery.title")}</h2><StatusBadge kind="delivery" value={delivery.status} /></div>
          <p className="text-sm">{t("adminReview.delivery.agent")}: <strong>{delivery.agent ? delivery.agent.fullName : t("adminReview.delivery.unassigned")}</strong></p>
          <Link to="/admin/deliveries" className="link mt-2 inline-block text-sm">{t("adminReview.delivery.open")}</Link>
        </section>
      ) : null}

      {Array.isArray(application.statusHistory) && application.statusHistory.length > 0 ? (
        <section className="card">
          <h2 className="mb-3 text-lg font-bold">{t("adminReview.history.title")}</h2>
          <ol className="divide-y divide-line text-sm dark:divide-[#2f3670]">
            {application.statusHistory.map((entry, idx) => (
              <li key={idx} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge kind="application" value={entry.status || entry.toStatus} />
                  <span className="text-xs text-muted">
                    {entry.actor && entry.actor.fullName ? entry.actor.fullName : t("adminReview.history.system")}
                  </span>
                  {entry.note ? <span className="text-xs">{entry.note}</span> : null}
                </div>
                <span className="text-xs text-muted">{formatDateTime(entry.at || entry.createdAt, language)}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
