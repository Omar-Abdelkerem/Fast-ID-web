// WizardStepper.jsx: shows the 4 steps of the application wizard (Details, Documents, Address, Review).
// Used by src/pages/citizen/Apply.jsx.
import { useLanguage } from "../../../context/LanguageContext";

const stepNumbers = [1, 2, 3, 4];

export default function WizardStepper({ currentStep, onStepClick }) {
  const { t } = useLanguage();

  return (
    <ol className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {stepNumbers.map((number) => {
        const isCurrent = currentStep === number;
        const isDone = currentStep > number;
        const pillClass = isCurrent
          ? "border-blue bg-blue text-white"
          : isDone
            ? "border-blue/30 bg-sky text-navy dark:bg-[#232963] dark:text-white"
            : "border-line bg-white text-muted dark:border-[#2f3670] dark:bg-[#1b2048]";

        return (
          <li key={number}>
            <button
              type="button"
              onClick={() => onStepClick(number)}
              aria-current={isCurrent ? "step" : undefined}
              className={"flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-start text-xs font-bold transition-colors " + pillClass}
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
