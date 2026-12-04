// StepDocuments.jsx: Step 2 of the Apply wizard — uploads and deletes required documents with progress.
// Validates file type and size before sending to POST /applications/:id/attachments.
import { useState } from "react";
import { deleteAttachment, uploadAttachment } from "../../../api/applications";
import { useLanguage } from "../../../context/LanguageContext";
import { useToast } from "../../../context/ToastContext";
import { getErrorText } from "../../../utils/validators";

function toMegabytes(bytes) {
  return Math.round((bytes / 1048576) * 100) / 100;
}

export default function StepDocuments({ applicationId, requirements, attachments, missingKeys, onAttachmentsChange }) {
  const { t, localize } = useLanguage();
  const toast = useToast();
  const [progressByKey, setProgressByKey] = useState({});
  const [errorByKey, setErrorByKey] = useState({});
  const [deletingId, setDeletingId] = useState("");

  if (!requirements || requirements.length === 0) {
    return <div className="card text-sm text-muted">{t("apply.documents.empty")}</div>;
  }

  async function handleFileSelect(req, event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = "";
    if (!file) return;

    const typesText = req.allowedMimeTypes.map((type) => type.split("/")[1].toUpperCase()).join(", ");
    const maxMb = toMegabytes(req.maxSizeBytes);
    if (!req.allowedMimeTypes.includes(file.type)) {
      setErrorByKey({ ...errorByKey, [req.key]: t("apply.documents.clientErrors.unsupportedType").replace("{types}", typesText) });
      return;
    }
    if (file.size > req.maxSizeBytes) {
      setErrorByKey({ ...errorByKey, [req.key]: t("apply.documents.clientErrors.tooLarge").replace("{maxMb}", maxMb) });
      return;
    }

    setErrorByKey((prev) => ({ ...prev, [req.key]: "" }));
    setProgressByKey((prev) => ({ ...prev, [req.key]: 0 }));
    try {
      const result = await uploadAttachment(applicationId, req.key, file, (percent) => {
        setProgressByKey((prev) => ({ ...prev, [req.key]: percent }));
      });
      onAttachmentsChange((prevList) => {
        const filtered = prevList.filter((item) => item.requirementKey !== req.key);
        return [...filtered, result.data];
      });
      toast.success(t("apply.documents.toasts.uploaded"));
    } catch (error) {
      setErrorByKey((prev) => ({ ...prev, [req.key]: getErrorText(error.code, t, "apply.errors.") }));
    }
    setProgressByKey((prev) => ({ ...prev, [req.key]: null }));
  }

  async function handleDeleteClick(attachment) {
    setDeletingId(attachment.id);
    try {
      await deleteAttachment(applicationId, attachment.id);
      onAttachmentsChange((prevList) => prevList.filter((item) => item.id !== attachment.id));
      toast.success(t("apply.documents.toasts.deleted"));
    } catch (error) {
      toast.error(getErrorText(error.code, t, "apply.errors."));
    }
    setDeletingId("");
  }

  return (
    <section className="card space-y-4">
      <div>
        <h2 className="text-lg font-bold">{t("apply.documents.title")}</h2>
        <p className="text-sm text-muted">{t("apply.documents.subtitle")}</p>
      </div>
      <ul className="space-y-3">
        {requirements.map((req) => {
          const uploaded = attachments.find((item) => item.requirementKey === req.key);
          const percent = progressByKey[req.key];
          const isUploading = percent !== undefined && percent !== null;
          const isMissing = missingKeys.includes(req.key) && !uploaded;
          const typesText = req.allowedMimeTypes.map((type) => type.split("/")[1].toUpperCase()).join(", ");
          const metaText = t("apply.documents.allowedMeta").replace("{types}", typesText).replace("{maxMb}", toMegabytes(req.maxSizeBytes));

          return (
            <li key={req.key} className={"rounded-xl border p-4 " + (isMissing ? "border-danger bg-danger-bg/30" : "border-line dark:border-[#2f3670]")}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">
                    {localize(req.label)}{" "}
                    <span className="text-xs text-muted">({req.required ? t("apply.documents.required") : t("apply.documents.optional")})</span>
                  </p>
                  <p className="text-xs text-muted">{metaText}</p>
                </div>
                <label className="btn-secondary btn-sm cursor-pointer">
                  <span>{uploaded ? t("apply.documents.replaceFile") : t("apply.documents.chooseFile")}</span>
                  <input type="file" accept={req.allowedMimeTypes.join(",")} className="hidden" disabled={isUploading} onChange={(event) => handleFileSelect(req, event)} />
                </label>
              </div>
              {isUploading ? (
                <div className="mt-2">
                  <p className="text-xs text-muted">{t("apply.documents.uploading").replace("{percent}", percent)}</p>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-line"><div className="h-full bg-blue" style={{ width: percent + "%" }} /></div>
                </div>
              ) : null}
              {uploaded ? (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-page px-3 py-2 text-xs dark:bg-[#151a3d]">
                  <span className="font-semibold" dir="auto">{uploaded.originalName || uploaded.fileName}</span>
                  <button type="button" onClick={() => handleDeleteClick(uploaded)} disabled={deletingId === uploaded.id} className="font-semibold text-danger hover:underline">
                    {t("apply.documents.deleteFile")}
                  </button>
                </div>
              ) : null}
              {errorByKey[req.key] ? <p role="alert" className="field-error">{errorByKey[req.key]}</p> : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
