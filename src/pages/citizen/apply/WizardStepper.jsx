// WizardStepper.jsx: shows the 4 steps of the application wizard (Details, Documents, Address, Review).
// Used by src/pages/citizen/Apply.jsx.
import { useLanguage } from "../../../context/LanguageContext";

const stepNumbers = [1, 2, 3, 4];

export default function WizardStepper({ currentStep, onStepClick, disabled }) {
  const { t } = useLanguage();

  return (
    <ol className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {stepNumbers.map((number) => {
        const isCurrent = currentStep === number;
        const isDone = currentStep > number;
        let pillClass = "border-line bg-white text-muted dark:border-[#2f3670] dark:bg-[#1b2048]";
        if (isCurrent) pillClass = "border-blue bg-blue text-white";
        else if (isDone) pillClass = "border-blue/30 bg-sky text-navy dark:bg-[#232963] dark:text-white";

        return (
          <li key={number}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onStepClick(number)}
              aria-current={isCurrent ? "step" : undefined}
              className={"flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-start text-xs font-bold transition-colors disabled:opacity-60 " + pillClass}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/10">
                {number}
              </span>
              <span className="truncate">{t("apply.steps." + number)}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
