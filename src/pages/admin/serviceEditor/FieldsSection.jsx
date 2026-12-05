// FieldsSection.jsx: list editor for dynamic form fields inside ServiceEditor.
import { useLanguage } from "../../../context/LanguageContext";

const fieldTypes = ["TEXT", "TEXTAREA", "NUMBER", "DATE", "SELECT", "CHECKBOX"];

export default function FieldsSection({ fields, error, onChange }) {
  const { t } = useLanguage();

  function handleAddField() {
    onChange([...fields, { key: "", labelAr: "", labelEn: "", helpText: null, type: "TEXT", required: false, options: [], validation: {} }]);
  }

  function updateField(index, patch) {
    onChange(fields.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function moveField(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= fields.length) return;
    const copy = [...fields];
    const current = copy[index];
    copy[index] = copy[target];
    copy[target] = current;
    onChange(copy);
  }

  return (
    <section className="card space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">{t("adminServices.editor.formFields")}</h2>
        <button type="button" onClick={handleAddField} disabled={fields.length >= 30} className="btn-secondary btn-sm">{t("adminServices.editor.addField")}</button>
      </div>
      {error ? <p role="alert" className="field-error">{error}</p> : null}
      {fields.length === 0 ? <p className="text-sm text-muted">{t("adminServices.editor.noFields")}</p> : null}
      {fields.map((field, index) => (
        <div key={index} className="space-y-3 rounded-xl border border-line p-4 dark:border-[#2f3670]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold">{t("adminServices.editor.fieldN").replace("{n}", index + 1)}</span>
            <div className="flex gap-2 text-xs">
              <button type="button" onClick={() => moveField(index, -1)} disabled={index === 0} className="link disabled:opacity-40">{t("adminServices.editor.moveUp")}</button>
              <button type="button" onClick={() => moveField(index, 1)} disabled={index === fields.length - 1} className="link disabled:opacity-40">{t("adminServices.editor.moveDown")}</button>
              <button type="button" onClick={() => onChange(fields.filter((_, i) => i !== index))} className="font-semibold text-danger hover:underline">{t("adminServices.editor.remove")}</button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <div><label className="label">{t("adminServices.editor.key")}</label><input dir="ltr" className="input text-start" value={field.key} onChange={(e) => updateField(index, { key: e.target.value })} /></div>
            <div><label className="label">{t("adminServices.editor.label")} ({t("adminServices.lang.ar")})</label><input className="input" value={field.labelAr} onChange={(e) => updateField(index, { labelAr: e.target.value })} /></div>
            <div><label className="label">{t("adminServices.editor.label")} ({t("adminServices.lang.en")})</label><input dir="ltr" className="input text-start" value={field.labelEn} onChange={(e) => updateField(index, { labelEn: e.target.value })} /></div>
            <div>
              <label className="label">{t("adminServices.editor.type")}</label>
              <select className="select" value={field.type} onChange={(e) => updateField(index, { type: e.target.value })}>
                {fieldTypes.map((type) => <option key={type} value={type}>{t("adminServices.fieldType." + type)}</option>)}
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={field.required} onChange={(e) => updateField(index, { required: e.target.checked })} />
            {t("adminServices.editor.required")}
          </label>
          {field.type === "SELECT" ? (
            <div className="space-y-2 rounded-lg bg-page p-3 dark:bg-[#151a3d]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">{t("adminServices.editor.options")}</span>
                <button type="button" className="link text-xs" onClick={() => updateField(index, { options: [...field.options, { value: "", labelAr: "", labelEn: "" }] })}>
                  {t("adminServices.editor.addOption")}
                </button>
              </div>
              {field.options.map((opt, optIdx) => (
                <div key={optIdx} className="grid gap-2 sm:grid-cols-4">
                  <input dir="ltr" placeholder={t("adminServices.editor.optionValue")} className="input py-1.5 text-xs" value={opt.value} onChange={(e) => updateField(index, { options: field.options.map((o, j) => (j === optIdx ? { ...o, value: e.target.value } : o)) })} />
                  <input placeholder={t("adminServices.lang.ar")} className="input py-1.5 text-xs" value={opt.labelAr} onChange={(e) => updateField(index, { options: field.options.map((o, j) => (j === optIdx ? { ...o, labelAr: e.target.value } : o)) })} />
                  <input dir="ltr" placeholder={t("adminServices.lang.en")} className="input py-1.5 text-xs" value={opt.labelEn} onChange={(e) => updateField(index, { options: field.options.map((o, j) => (j === optIdx ? { ...o, labelEn: e.target.value } : o)) })} />
                  <button type="button" className="text-xs text-danger hover:underline" onClick={() => updateField(index, { options: field.options.filter((_, j) => j !== optIdx) })}>{t("adminServices.editor.remove")}</button>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ))}
    </section>
  );
}
