// BasicsSection.jsx: basic service fields (ID slug, Arabic/English name & description, category, fee, SLA, validity).
// Used only by src/pages/admin/ServiceEditor.jsx.
import FormField from "../../../components/FormField";
import { useLanguage } from "../../../context/LanguageContext";

const categories = ["IDENTITY", "LICENSE", "CIVIL_RECORD", "OTHER"];

export default function BasicsSection({ form, errors, isNew, onChange }) {
  const { t } = useLanguage();

  return (
    <section className="card space-y-4">
      <h2 className="text-lg font-bold">{t("adminServices.editor.basics")}</h2>

      <FormField id="svc-id" label={t("adminServices.editor.id")} required={isNew} hint={isNew ? t("adminServices.editor.idHint") : t("adminServices.editor.idLocked")} error={errors.id}>
        <input id="svc-id" dir="ltr" className="input text-start" value={form.id} disabled={!isNew} onChange={(event) => onChange("id", event.target.value)} />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="svc-name-ar" label={t("adminServices.editor.name") + " (" + t("adminServices.lang.ar") + ")"} required error={errors.name}>
          <input id="svc-name-ar" className="input" value={form.nameAr} onChange={(event) => onChange("nameAr", event.target.value)} />
        </FormField>
        <FormField id="svc-name-en" label={t("adminServices.editor.name") + " (" + t("adminServices.lang.en") + ")"} required>
          <input id="svc-name-en" dir="ltr" className="input text-start" value={form.nameEn} onChange={(event) => onChange("nameEn", event.target.value)} />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="svc-desc-ar" label={t("adminServices.editor.description") + " (" + t("adminServices.lang.ar") + ")"} required error={errors.description}>
          <textarea id="svc-desc-ar" className="textarea" value={form.descAr} onChange={(event) => onChange("descAr", event.target.value)} />
        </FormField>
        <FormField id="svc-desc-en" label={t("adminServices.editor.description") + " (" + t("adminServices.lang.en") + ")"} required>
          <textarea id="svc-desc-en" dir="ltr" className="textarea text-start" value={form.descEn} onChange={(event) => onChange("descEn", event.target.value)} />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField id="svc-cat" label={t("adminServices.editor.category")} required>
          <select id="svc-cat" className="select" value={form.category} onChange={(event) => onChange("category", event.target.value)}>
            {categories.map((cat) => <option key={cat} value={cat}>{t("adminServices.category." + cat)}</option>)}
          </select>
        </FormField>
        <FormField id="svc-fee" label={t("adminServices.editor.fee")} hint={t("adminServices.editor.feeHint")} error={errors.feeEgp}>
          <input id="svc-fee" type="number" step="0.01" min="0" max="100000" className="input" value={form.feeEgp} onChange={(event) => onChange("feeEgp", event.target.value)} />
        </FormField>
        <FormField id="svc-sla" label={t("adminServices.editor.slaDays")} error={errors.slaDays}>
          <input id="svc-sla" type="number" min="1" max="90" className="input" value={form.slaDays} onChange={(event) => onChange("slaDays", event.target.value)} />
        </FormField>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={form.neverExpires} onChange={(event) => onChange("neverExpires", event.target.checked)} />
          {t("adminServices.editor.neverExpires")}
        </label>
        {!form.neverExpires ? (
          <div className="w-40">
            <FormField id="svc-validity" label={t("adminServices.editor.validityYears")} error={errors.validityYears}>
              <input id="svc-validity" type="number" min="1" max="30" className="input" value={form.validityYears} onChange={(event) => onChange("validityYears", event.target.value)} />
            </FormField>
          </div>
        ) : null}
      </div>
    </section>
  );
}
