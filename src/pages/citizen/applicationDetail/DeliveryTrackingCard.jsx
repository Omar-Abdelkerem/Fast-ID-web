// DeliveryTrackingCard.jsx: shows delivery status, agent contact and the 6-digit code
// ONLY while the delivery status is OUT_FOR_DELIVERY. Used by ApplicationDetail.jsx.
import StatusBadge from "../../../components/StatusBadge";
import { useLanguage } from "../../../context/LanguageContext";

export default function DeliveryTrackingCard({ delivery }) {
  const { t } = useLanguage();
  const isOutForDelivery = delivery.status === "OUT_FOR_DELIVERY";

  return (
    <section className="card space-y-3" aria-labelledby="delivery-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="delivery-title" className="text-lg font-bold">{t("applications.delivery.title")}</h2>
        <StatusBadge kind="delivery" value={delivery.status} />
      </div>

      {delivery.attempts > 0 ? (
        <p className="text-sm">{t("applications.delivery.attempts").replace("{count}", delivery.attempts)}</p>
      ) : null}

      {delivery.lastFailure ? (
        <div className="rounded-xl bg-red-50 p-3 text-sm dark:bg-[#4a1f24]">
          <p className="flex items-center gap-1 font-semibold text-danger dark:text-[#ff8a80]">
            <span className="material-icons text-[18px]" aria-hidden="true">report_problem</span>
            {t("applications.delivery.lastFailure")}
          </p>
          <p>
            {t("applications.reasons." + delivery.lastFailure.reasonCode)}
            {delivery.lastFailure.reason ? ": " + delivery.lastFailure.reason : ""}
          </p>
        </div>
      ) : null}

      {isOutForDelivery && delivery.deliveryCode ? (
        <div className="rounded-2xl bg-beige p-4 text-center dark:bg-[#232963]">
          <p className="text-sm text-muted">{t("applications.delivery.codeLabel")}</p>
          <p dir="ltr" className="my-2 font-mono text-5xl font-bold tracking-[0.3em]">
            {delivery.deliveryCode}
          </p>
          <p className="text-sm font-semibold">{t("applications.delivery.codeWarning")}</p>
        </div>
      ) : null}

      {isOutForDelivery && delivery.agent ? (
        <p className="text-sm">
          {t("applications.delivery.agent")}: <span className="font-semibold">{delivery.agent.fullName}</span>
          {delivery.agent.phone ? (
            <>
              {" · "}
              <a href={"tel:" + delivery.agent.phone} className="link" dir="ltr">{delivery.agent.phone}</a>
            </>
          ) : null}
        </p>
      ) : null}
    </section>
  );
}
