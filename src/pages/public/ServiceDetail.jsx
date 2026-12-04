// ServiceDetail.jsx: full details of one government service (/services/:serviceId),
// showing fee, SLA days, validity, required documents, form questions and the Apply button.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getService } from "../../api/services";
import EmptyState from "../../components/EmptyState";
import ErrorMessage from "../../components/ErrorMessage";
import Spinner from "../../components/Spinner";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { formatMoney } from "../../utils/format";

function toMegabytes(bytes) {
  return Math.round((bytes / 1048576) * 100) / 100;
}

export default function ServiceDetail() {
  const { serviceId } = useParams();
  const { user } = useAuth();
  const { language, t, localize } = useLanguage();
  const [service, setService] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState("");

  async function loadService() {
    setIsLoading(true);
    setErrorCode("");
    try {
      const result = await getService(serviceId);
      setService(result.data);
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    loadService();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId]);

  if (isLoading) return <Spinner />;
  if (errorCode === "SERVICE_NOT_FOUND") {
    return (
      <EmptyState
        title={t("catalog.detail.notFoundTitle")}
        text={t("catalog.detail.notFoundText")}
        action={<Link to="/services" className="btn-primary">{t("catalog.detail.backToCatalog")}</Link>}
      />
    );
  }
  if (errorCode) return <ErrorMessage code={errorCode} onRetry={loadService} />;

  const feeLabel = service.fee.amount === 0 ? t("catalog.service.free") : formatMoney(service.fee, language);
  const validityLabel = service.validityYears === null
    ? t("catalog.detail.noExpiry")
    : t("catalog.detail.years").replace("{count}", service.validityYears);

  // Visitors go through login and come back to apply. Citizens apply directly. Staff see no button.
  let applyLink = "";
  if (!user) applyLink = "/login?from=" + encodeURIComponent("/apply/" + service.id);
  else if (user.role === "CITIZEN") applyLink = "/apply/" + service.id;

  return (
    <div className="space-y-6">
      <Link to="/services" className="link text-sm">{t("catalog.detail.backToCatalog")}</Link>

      <header className="card">
        <span className="badge mb-2 bg-beige text-espresso dark:bg-[#232963] dark:text-[#E8F0FE]">
          {t("catalog.category." + service.category)}
        </span>
        <h1 className="page-title">{localize(service.name)}</h1>
        <p className="mt-2 text-muted">{localize(service.description)}</p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <dt className="text-xs text-muted">{t("catalog.detail.fee")}</dt>
            <dd className="font-bold">{feeLabel}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t("catalog.detail.sla")}</dt>
            <dd className="font-bold">{t("catalog.service.decisionWithin").replace("{count}", service.slaDays)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t("catalog.detail.validity")}</dt>
            <dd className="font-bold">{validityLabel}</dd>
          </div>
        </dl>
        {applyLink ? <div className="mt-5"><Link to={applyLink} className="btn-primary">{t("catalog.detail.apply")}</Link></div> : null}
      </header>

      <section className="card">
        <h2 className="mb-3 text-lg font-bold">{t("catalog.detail.documents")}</h2>
        {service.requiredDocuments.length === 0 ? (
          <p className="text-sm text-muted">{t("catalog.detail.noDocuments")}</p>
        ) : (
          <ul className="divide-y divide-line dark:divide-[#2f3670]">
            {service.requiredDocuments.map((doc) => (
              <li key={doc.key} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span className="font-semibold">{localize(doc.label)}</span>
                <span className="text-muted">
                  {doc.required ? t("catalog.detail.required") : t("catalog.detail.optional")} ·{" "}
                  {doc.allowedMimeTypes.map((type) => type.split("/")[1].toUpperCase()).join(", ")} ·{" "}
                  {t("catalog.detail.maxSize").replace("{size}", toMegabytes(doc.maxSizeBytes))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="mb-3 text-lg font-bold">{t("catalog.detail.questions")}</h2>
        {service.formSchema.fields.length === 0 ? (
          <p className="text-sm text-muted">{t("catalog.detail.noQuestions")}</p>
        ) : (
          <ul className="list-disc space-y-1 ps-5 text-sm">
            {service.formSchema.fields.map((field) => (
              <li key={field.key}>{localize(field.label)}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
