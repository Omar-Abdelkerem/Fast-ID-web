// StepAddress.jsx: Step 3 of the Apply wizard — controlled delivery address form with governorates.
// Used by src/pages/citizen/Apply.jsx.
import FormField from "../../../components/FormField";
import { useLanguage } from "../../../context/LanguageContext";

export default function StepAddress({ address, governorates, errors, onChange, onSaveAddress, isSaving }) {
  const { t, localize } = useLanguage();

  return (
    <section className="card space-y-4">
      <div>
        <h2 className="text-lg font-bold">{t("apply.delivery.title")}</h2>
        <p className="text-sm text-muted">{t("apply.delivery.subtitle")}</p>
      </div>

      <FormField id="addr-gov" label={t("apply.delivery.governorate")} required error={errors.governorate}>
        <select
          id="addr-gov"
          className="select"
          value={address.governorate}
          aria-invalid={errors.governorate ? "true" : undefined}
          onChange={(event) => onChange("governorate", event.target.value)}
        >
          <option value="">{t("apply.delivery.governoratePlaceholder")}</option>
          {governorates.map((gov) => (
            <option key={gov.code} value={gov.code}>{localize(gov.name)}</option>
          ))}
        </select>
      </FormField>

      <FormField id="addr-city" label={t("apply.delivery.city")} required error={errors.city}>
        <input
          id="addr-city"
          className="input"
          value={address.city}
          aria-invalid={errors.city ? "true" : undefined}
          onChange={(event) => onChange("city", event.target.value)}
        />
      </FormField>

      <FormField id="addr-line" label={t("apply.delivery.addressLine")} required hint={t("apply.delivery.addressHint")} error={errors.addressLine}>
        <input
          id="addr-line"
          className="input"
          value={address.addressLine}
          aria-invalid={errors.addressLine ? "true" : undefined}
          onChange={(event) => onChange("addressLine", event.target.value)}
        />
      </FormField>

      <FormField id="addr-phone" label={t("apply.delivery.phone")} required hint={t("apply.delivery.phoneHint")} error={errors.phone}>
        <input
          id="addr-phone"
          type="tel"
          dir="ltr"
          className="input text-start"
          value={address.phone}
          aria-invalid={errors.phone ? "true" : undefined}
          onChange={(event) => onChange("phone", event.target.value)}
        />
      </FormField>

      <FormField id="addr-notes" label={t("apply.delivery.notes")} hint={t("apply.delivery.notesHint")} error={errors.notes}>
        <textarea
          id="addr-notes"
          rows={3}
          className="textarea"
          value={address.notes}
          aria-invalid={errors.notes ? "true" : undefined}
          onChange={(event) => onChange("notes", event.target.value)}
        />
      </FormField>

      <div>
        <button type="button" onClick={onSaveAddress} disabled={isSaving} className="btn-secondary btn-sm">
          {isSaving ? t("apply.actions.saving") : t("apply.delivery.saveAddress")}
        </button>
      </div>
    </section>
  );
}
