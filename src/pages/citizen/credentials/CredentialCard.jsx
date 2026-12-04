// CredentialCard.jsx: displays one digital credential with its QR code, status and copy-link button.
// Used by src/pages/citizen/Credentials.jsx.
import QrCodeBox from "../../../components/QrCodeBox";
import StatusBadge from "../../../components/StatusBadge";
import { useLanguage } from "../../../context/LanguageContext";
import { useToast } from "../../../context/ToastContext";
import { formatDate } from "../../../utils/format";

export default function CredentialCard({ credential }) {
  const { language, t, localize } = useLanguage();
  const toast = useToast();

  const verifyUrl = window.location.origin + "/verify/" + credential.qrToken;
  const isInactive = credential.status !== "ACTIVE";

  async function handleCopyClick() {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      toast.success(t("credentials.card.copied"));
    } catch {
      toast.error(t("credentials.card.copyFailed"));
    }
  }

  return (
    <article className={"card flex flex-col gap-4 sm:flex-row " + (isInactive ? "opacity-70" : "")}>
      <div className="self-center">
        <QrCodeBox value={verifyUrl} size={132} />
      </div>
      <div className="flex-1 space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="text-lg font-bold">{localize(credential.service.name)}</h2>
          <StatusBadge kind="credential" value={credential.status} />
        </div>
        {isInactive ? (
          <p role="note" className="text-sm font-semibold text-danger dark:text-[#ff8a80]">
            {t("credentials.card." + credential.status)}
          </p>
        ) : null}
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted">{t("credentials.card.number")}</dt>
            <dd className="font-mono font-semibold" dir="ltr">{credential.number || credential.credentialNumber}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t("credentials.card.holder")}</dt>
            <dd className="font-semibold" dir="auto">{credential.holderName}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t("credentials.card.issuedAt")}</dt>
            <dd className="font-semibold">{formatDate(credential.issuedAt, language)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t("credentials.card.expiresAt")}</dt>
            <dd className="font-semibold">
              {credential.expiresAt ? formatDate(credential.expiresAt, language) : t("credentials.card.noExpiry")}
            </dd>
          </div>
        </dl>
        <button type="button" className="btn-secondary btn-sm" onClick={handleCopyClick}>
          <span className="material-icons text-[16px]" aria-hidden="true">link</span>
          {t("credentials.card.copyLink")}
        </button>
      </div>
    </article>
  );
}
