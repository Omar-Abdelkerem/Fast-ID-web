// VerifyResult.jsx: public verification result page (/verify/:qrToken).
// Shows whether a credential is ACTIVE, REVOKED, EXPIRED or not found.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { verifyCredential } from "../../api/verify";
import ErrorMessage from "../../components/ErrorMessage";
import Spinner from "../../components/Spinner";
import { useLanguage } from "../../context/LanguageContext";
import { formatDate } from "../../utils/format";

const statusBoxes = {
  ACTIVE: { icon: "verified", box: "bg-green-100 text-success dark:bg-[#17382c] dark:text-[#7fd1a8]" },
  REVOKED: { icon: "gpp_bad", box: "bg-red-100 text-danger dark:bg-[#4a1f24] dark:text-[#ff8a80]" },
  EXPIRED: { icon: "history_toggle_off", box: "bg-amber-100 text-warning dark:bg-[#3d3010] dark:text-[#f0c36a]" },
};

export default function VerifyResult() {
  const { qrToken } = useParams();
  const { language, t, localize } = useLanguage();
  const [resultData, setResultData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState("");

  async function loadVerification() {
    setIsLoading(true);
    setErrorCode("");
    try {
      const result = await verifyCredential(qrToken);
      setResultData(result.data);
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    loadVerification();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qrToken]);

  if (isLoading) return <Spinner />;
  if (errorCode === "CREDENTIAL_NOT_FOUND") {
    return (
      <div className="mx-auto max-w-lg text-center">
        <div role="alert" className="card space-y-3 py-8">
          <span className="material-icons text-5xl text-muted" aria-hidden="true">search_off</span>
          <h1 className="page-title">{t("verify.result.notFoundTitle")}</h1>
          <p className="text-sm text-muted">{t("verify.result.notFoundText")}</p>
          <Link to="/verify" className="btn-primary">{t("verify.result.tryAnother")}</Link>
        </div>
      </div>
    );
  }
  if (errorCode) return <ErrorMessage code={errorCode} onRetry={loadVerification} />;

  const isValid = resultData.valid;
  const status = resultData.status;
  const credential = resultData.credential;
  const visual = isValid ? statusBoxes.ACTIVE : statusBoxes[status] || statusBoxes.EXPIRED;

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <div role="status" className={"rounded-2xl p-6 text-center " + visual.box}>
        <span className="material-icons text-6xl" aria-hidden="true">{visual.icon}</span>
        <h1 className="font-heading text-2xl font-bold">
          {isValid ? t("verify.result.valid") : t("verify.result." + status)}
        </h1>
        <p className="mt-1 text-sm">
          {isValid ? t("verify.result.validText") : t("verify.result." + status + "Text")}
        </p>
      </div>

      <dl className="card grid gap-3 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted">{t("verify.result.number")}</dt>
          <dd className="font-mono font-semibold" dir="ltr">{credential.number}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">{t("verify.result.service")}</dt>
          <dd className="font-semibold">{localize(credential.service && credential.service.name)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">{t("verify.result.holder")}</dt>
          <dd className="font-semibold" dir="auto">{credential.holderName}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">{t("verify.result.issuedAt")}</dt>
          <dd className="font-semibold">{formatDate(credential.issuedAt, language)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">{t("verify.result.expiresAt")}</dt>
          <dd className="font-semibold">
            {credential.expiresAt ? formatDate(credential.expiresAt, language) : t("verify.result.noExpiry")}
          </dd>
        </div>
      </dl>

      <div className="text-center">
        <Link to="/verify" className="link text-sm">{t("verify.result.tryAnother")}</Link>
      </div>
    </div>
  );
}
