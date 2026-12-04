// ServiceCard.jsx: clickable card showing one government service (category, name, fee and days).
// Used by Landing and Services pages in this folder.
import { Link } from "react-router-dom";
import { useLanguage } from "../../context/LanguageContext";
import { formatMoney } from "../../utils/format";

export default function ServiceCard({ service }) {
  const { language, t, localize } = useLanguage();
  const feeLabel = service.fee.amount === 0 ? t("catalog.service.free") : formatMoney(service.fee, language);
  const daysLabel = t("catalog.service.decisionWithin").replace("{count}", service.slaDays);

  return (
    <Link to={"/services/" + service.id} className="card flex h-full flex-col gap-2 transition-shadow hover:shadow-md">
      <span className="badge self-start bg-beige text-espresso dark:bg-[#232963] dark:text-[#E8F0FE]">
        {t("catalog.category." + service.category)}
      </span>
      <h3 className="text-lg font-bold">{localize(service.name)}</h3>
      <p className="line-clamp-3 flex-1 text-sm text-muted">{localize(service.description)}</p>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold">{feeLabel}</span>
        <span className="text-muted">{daysLabel}</span>
      </div>
    </Link>
  );
}
