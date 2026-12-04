// StepDetails.jsx: Step 1 of the Apply wizard — renders the service's dynamic form fields.
// Supports TEXT, TEXTAREA, NUMBER, DATE, SELECT and CHECKBOX as plain controlled inputs.
import FormField from "../../../components/FormField";
import { useLanguage } from "../../../context/LanguageContext";

export default function StepDetails({ fields, answers, errors, onChange, onSaveDraft, isSaving }) {
  const { t, localize } = useLanguage();

  if (!fields || fields.length === 0) {
    return <div className="card text-sm text-muted">{t("apply.form.noFields")}</div>;
  }

  function renderInput(field) {
    const value = answers[field.key];
    const hasError = Boolean(errors[field.key]);

    if (field.type === "TEXTAREA") {
      return (
        <textarea
          id={"field-" + field.key}
          className="textarea"
          value={value || ""}
          aria-invalid={hasError ? "true" : undefined}
          onChange={(event) => onChange(field.key, event.target.value)}
        />
      );
    }
    if (field.type === "SELECT") {
      return (
        <select
          id={"field-" + field.key}
          className="select"
          value={value || ""}
          aria-invalid={hasError ? "true" : undefined}
          onChange={(event) => onChange(field.key, event.target.value)}
        >
          <option value="">{t("apply.form.selectPlaceholder")}</option>
          {(field.options || []).map((option) => (
            <option key={option.value} value={option.value}>{localize(option.label)}</option>
          ))}
        </select>
      );
    }
    if (field.type === "CHECKBOX") {
      return (
        <label className="flex items-center gap-2 text-sm">
          <input
            id={"field-" + field.key}
            type="checkbox"
            checked={Boolean(value)}
            onChange={(event) => onChange(field.key, event.target.checked)}
          />
          <span>{localize(field.label)}</span>
        </label>
      );
    }
    let inputType = "text";
    if (field.type === "NUMBER") inputType = "number";
    else if (field.type === "DATE") inputType = "date";
    return (
      <input
        id={"field-" + field.key}
        type={inputType}
        step={field.type === "NUMBER" ? "any" : undefined}
        className="input"
        value={value === undefined || value === null ? "" : value}
        aria-invalid={hasError ? "true" : undefined}
        onChange={(event) => onChange(field.key, event.target.value)}
      />
    );
  }

  return (
    <section className="card space-y-4">
      <p className="text-xs text-muted">{t("apply.form.requiredHint")}</p>
      {fields.map((field) => (
        <FormField
          key={field.key}
          id={"field-" + field.key}
          label={field.type === "CHECKBOX" ? "" : localize(field.label)}
          required={field.type !== "CHECKBOX" && field.required}
          hint={field.helpText ? localize(field.helpText) : ""}
          error={errors[field.key]}
        >
          {renderInput(field)}
        </FormField>
      ))}
      <div className="pt-2">
        <button type="button" onClick={onSaveDraft} disabled={isSaving} className="btn-secondary btn-sm">
          {isSaving ? t("apply.actions.saving") : t("apply.actions.saveDraft")}
        </button>
      </div>
    </section>
  );
}
