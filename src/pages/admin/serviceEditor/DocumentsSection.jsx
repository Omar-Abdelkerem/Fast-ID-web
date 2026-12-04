// DocumentsSection.jsx: list editor for required documents inside ServiceEditor.
// Lets admins add, edit and remove document requirements.
import { useLanguage } from "../../../context/LanguageContext";

const allMimeTypes = ["image/jpeg", "image/png", "application/pdf"];

export default function DocumentsSection({ documents, error, onChange }) {
  const { t } = useLanguage();

  function handleAddDocument() {
    onChange([...documents, { key: "", labelAr: "", labelEn: "", required: true, allowedMimeTypes: ["application/pdf", "image/jpeg"], maxSizeMb: "5" }]);
  }

  function updateDocument(index, patch) {
    onChange(documents.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function toggleMime(index, mime) {
    const current = documents[index].allowedMimeTypes;
    const next = current.includes(mime) ? current.filter((item) => item !== mime) : [...current, mime];
    if (next.length > 0) updateDocument(index, { allowedMimeTypes: next });
  }

  return (
    <section className="card space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">{t("adminServices.editor.documents")}</h2>
        <button type="button" onClick={handleAddDocument} disabled={documents.length >= 10} className="btn-secondary btn-sm">{t("adminServices.editor.addDocument")}</button>
      </div>
      {error ? <p role="alert" className="field-error">{error}</p> : null}
      {documents.length === 0 ? <p className="text-sm text-muted">{t("adminServices.editor.noDocuments")}</p> : null}
      {documents.map((doc, index) => (
        <div key={index} className="space-y-3 rounded-xl border border-line p-4 dark:border-[#2f3670]">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold">{t("adminServices.editor.documentN").replace("{n}", index + 1)}</span>
            <button type="button" onClick={() => onChange(documents.filter((_, i) => i !== index))} className="text-xs font-semibold text-danger hover:underline">{t("adminServices.editor.remove")}</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="label">{t("adminServices.editor.key")}</label><input dir="ltr" className="input text-start" value={doc.key} onChange={(e) => updateDocument(index, { key: e.target.value })} /></div>
            <div><label className="label">{t("adminServices.editor.label")} ({t("adminServices.lang.ar")})</label><input className="input" value={doc.labelAr} onChange={(e) => updateDocument(index, { labelAr: e.target.value })} /></div>
            <div><label className="label">{t("adminServices.editor.label")} ({t("adminServices.lang.en")})</label><input dir="ltr" className="input text-start" value={doc.labelEn} onChange={(e) => updateDocument(index, { labelEn: e.target.value })} /></div>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={doc.required} onChange={(e) => updateDocument(index, { required: e.target.checked })} /> {t("adminServices.editor.required")}</label>
            <div className="flex items-center gap-2">
              {allMimeTypes.map((mime) => (
                <label key={mime} className="flex items-center gap-1 text-xs">
                  <input type="checkbox" checked={doc.allowedMimeTypes.includes(mime)} onChange={() => toggleMime(index, mime)} />
                  {mime.split("/")[1].toUpperCase()}
                </label>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs">
              <span>{t("adminServices.editor.maxSizeMb")}</span>
              <input type="number" min="0.5" max="10" step="0.5" className="input w-20 py-1" value={doc.maxSizeMb} onChange={(e) => updateDocument(index, { maxSizeMb: e.target.value })} />
            </label>
          </div>
        </div>
      ))}
    </section>
  );
}
