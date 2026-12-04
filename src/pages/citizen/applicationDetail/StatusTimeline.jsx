// StatusTimeline.jsx: vertical progress steps showing how an application moved through statuses.
// Used by ApplicationDetail.jsx.
import { useLanguage } from "../../../context/LanguageContext";
import { formatDateTime } from "../../../utils/format";

const pathSteps = ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "OUT_FOR_DELIVERY", "DELIVERED"];

const circleStyles = {
  done: "bg-blue text-white",
  current: "bg-blue text-white ring-4 ring-blue/30",
  todo: "bg-beige text-muted ring-1 ring-line dark:bg-[#232963] dark:ring-[#2f3670]",
  terminal: "bg-danger text-white",
};

export default function StatusTimeline({ application }) {
  const { language, t } = useLanguage();
  const status = application.status;
  const history = application.statusHistory || [];

  const reachedAt = {};
  for (const entry of history) {
    reachedAt[entry.status] = entry.at;
  }

  const steps = pathSteps.map((step) => ({
    key: step,
    state: step === status ? "current" : reachedAt[step] ? "done" : "todo",
    at: reachedAt[step],
  }));

  if (status === "REJECTED" || status === "CANCELLED") {
    steps.push({ key: status, state: "terminal", at: reachedAt[status] });
  }

  const stateLabels = {
    done: t("applications.timeline.done"),
    current: t("applications.timeline.current"),
    todo: t("applications.timeline.todo"),
    terminal: t("applications.timeline.ended"),
  };
  const icons = {
    done: "check",
    current: "radio_button_checked",
    todo: "radio_button_unchecked",
    terminal: status === "CANCELLED" ? "block" : "close",
  };

  return (
    <ol className="space-y-4" aria-label={t("applications.timeline.title")}>
      {steps.map((step, index) => (
        <li key={step.key} className="flex gap-3" aria-current={step.state === "current" ? "step" : undefined}>
          <div className="flex flex-col items-center">
            <span className={"flex h-8 w-8 items-center justify-center rounded-full " + circleStyles[step.state]}>
              <span className="material-icons text-[18px]" aria-hidden="true">{icons[step.state]}</span>
            </span>
            {index < steps.length - 1 ? <span className="mt-1 h-full min-h-[1rem] w-0.5 bg-line dark:bg-[#2f3670]" aria-hidden="true" /> : null}
          </div>
          <div className="pb-2">
            <p className={"font-semibold " + (step.state === "todo" ? "text-muted" : "")}>
              {t("applications.steps." + step.key)} <span className="text-xs font-normal text-muted">· {stateLabels[step.state]}</span>
            </p>
            {step.at ? <p className="text-xs text-muted">{formatDateTime(step.at, language)}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
