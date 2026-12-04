// StatusBadge.jsx: coloured pill with text for application, delivery, credential, payment and service statuses.
// Always shows a localized label (never colour alone) and falls back safely for unknown API values.
import { useLanguage } from "../context/LanguageContext";

const toneClasses = {
  success: "bg-success-bg text-success-dark border-success/25",
  warning: "bg-warning-bg text-warning-dark border-warning/25",
  info: "bg-sky text-navy border-blue/25",
  danger: "bg-danger-bg text-danger border-danger/25",
  dangerSolid: "bg-danger text-white border-danger",
  navySolid: "bg-navy text-white border-navy",
  neutral: "bg-white text-navy border-navy/30 dark:bg-[#1b2048] dark:text-sky dark:border-[#2f3670]",
};

const dotClasses = {
  success: "bg-success",
  warning: "bg-warning",
  info: "bg-blue",
  danger: "bg-danger",
  dangerSolid: "bg-white",
  navySolid: "bg-white",
  neutral: "bg-muted",
};

const toneByKind = {
  application: { DRAFT: "neutral", SUBMITTED: "warning", UNDER_REVIEW: "warning", APPROVED: "success", REJECTED: "dangerSolid", OUT_FOR_DELIVERY: "info", DELIVERED: "navySolid", CANCELLED: "neutral" },
  delivery: { PENDING_ASSIGNMENT: "warning", ASSIGNED: "info", OUT_FOR_DELIVERY: "info", DELIVERED: "navySolid", FAILED_ATTEMPT: "danger" },
  credential: { ACTIVE: "success", REVOKED: "dangerSolid", EXPIRED: "danger" },
  payment: { NOT_REQUIRED: "neutral", UNPAID: "warning", PAID: "success" },
  service: { DRAFT: "neutral", PUBLISHED: "success", UNPUBLISHED: "warning" },
};

function getTone(kind, value) {
  if (kind && toneByKind[kind] && toneByKind[kind][value]) return toneByKind[kind][value];
  for (const map of Object.values(toneByKind)) {
    if (map[value]) return map[value];
  }
  return "neutral";
}

export function StatusBadge({ kind, value }) {
  const { t } = useLanguage();
  const tone = getTone(kind, value);

  const scopedKey = kind === "service"
    ? "adminServices.availability." + value
    : (kind ? "status." + kind + "." + value : "");
  const flatKey = "status." + value;
  let label = value || "";
  if (scopedKey && t(scopedKey) !== scopedKey) label = t(scopedKey);
  else if (t(flatKey) !== flatKey) label = t(flatKey);

  return (
    <span className={"badge " + toneClasses[tone]}>
      <span aria-hidden="true" className={"h-1.5 w-1.5 shrink-0 rounded-full " + dotClasses[tone]} />
      <span>{label}</span>
    </span>
  );
}

export default StatusBadge;
