// Settings.jsx: admin system settings editor (/admin/settings) for support contact and public announcement.
// Validates email, phone and bilingual announcement, and sends only changed fields via PATCH /admin/settings.
import { useEffect, useState } from "react";
import { getSettings, updateSettings } from "../../api/settings";
import ErrorMessage from "../../components/ErrorMessage";
import FormField from "../../components/FormField";
import PageHeader from "../../components/PageHeader";
import Spinner from "../../components/Spinner";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { formatDateTime } from "../../utils/format";
import { getErrorText, isValidEmail, isValidPhone, normalizePhone } from "../../utils/validators";

export default function Settings() {
  const { language, t } = useLanguage();
  const toast = useToast();

  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState({ supportEmail: "", supportPhone: "", noAnnouncement: true, announcementAr: "", announcementEn: "" });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorCode, setErrorCode] = useState("");

  async function loadSettings() {
    setIsLoading(true);
    setErrorCode("");
    try {
      const result = await getSettings({ fresh: true });
      const data = result.data;
      setSaved(data);
      setForm({
        supportEmail: data.supportEmail || "",
        supportPhone: data.supportPhone || "",
        noAnnouncement: data.announcement === null,
        announcementAr: (data.announcement && data.announcement.ar) || "",
        announcementEn: (data.announcement && data.announcement.en) || "",
      });
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    loadSettings();
  }, []);

  function validateForm() {
    const found = {};
    if (form.supportEmail.trim() && !isValidEmail(form.supportEmail)) found.supportEmail = t("adminDashboard.validation.email");
    if (form.supportPhone.trim() && !isValidPhone(form.supportPhone)) found.supportPhone = t("adminDashboard.validation.phone");
    if (!form.noAnnouncement) {
      if (!form.announcementAr.trim()) found.announcementAr = t("adminDashboard.validation.announcementRequired");
      else if (form.announcementAr.trim().length > 300) found.announcementAr = t("adminDashboard.validation.announcementLength");
      if (!form.announcementEn.trim()) found.announcementEn = t("adminDashboard.validation.announcementRequired");
      else if (form.announcementEn.trim().length > 300) found.announcementEn = t("adminDashboard.validation.announcementLength");
    }
    return found;
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    const found = validateForm();
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }

    const changes = {};
    const email = form.supportEmail.trim() || null;
    const phone = form.supportPhone.trim() ? normalizePhone(form.supportPhone) : null;
    const announcement = form.noAnnouncement ? null : { ar: form.announcementAr.trim(), en: form.announcementEn.trim() };
    if (email !== saved.supportEmail) changes.supportEmail = email;
    if (phone !== saved.supportPhone) changes.supportPhone = phone;
    if (JSON.stringify(announcement) !== JSON.stringify(saved.announcement)) changes.announcement = announcement;

    if (Object.keys(changes).length === 0) {
      toast.info(t("adminDashboard.settings.noChanges"));
      return;
    }
    setIsSaving(true);
    try {
      const result = await updateSettings(changes);
      setSaved(result.data);
      toast.success(t("adminDashboard.settings.saved"));
    } catch (error) {
      toast.error(getErrorText(error.code, t));
    }
    setIsSaving(false);
  }

  if (isLoading) return <Spinner />;
  if (errorCode) return <ErrorMessage code={errorCode} onRetry={loadSettings} />;

  let previewText = "";
  if (!form.noAnnouncement) {
    previewText = language === "en" ? form.announcementEn : form.announcementAr;
  }

  function updateField(fieldName, value) {
    setForm({ ...form, [fieldName]: value });
    setErrors({ ...errors, [fieldName]: "" });
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={t("adminDashboard.settings.title")} subtitle={t("adminDashboard.settings.subtitle")} />
      <p className="mb-3 text-xs text-muted">{t("adminDashboard.settings.updatedAt")}: {formatDateTime(saved.updatedAt, language)}</p>

      <form onSubmit={handleFormSubmit} noValidate className="card space-y-4">
        <FormField id="supportEmail" label={t("adminDashboard.settings.supportEmail")} hint={t("adminDashboard.settings.emptyHint")} error={errors.supportEmail}>
          <input
            id="supportEmail"
            type="email"
            dir="ltr"
            className="input text-start"
            value={form.supportEmail}
            onChange={(event) => updateField("supportEmail", event.target.value)}
          />
        </FormField>
        <FormField id="supportPhone" label={t("adminDashboard.settings.supportPhone")} hint={t("adminDashboard.settings.emptyHint")} error={errors.supportPhone}>
          <input
            id="supportPhone"
            type="tel"
            dir="ltr"
            className="input text-start"
            value={form.supportPhone}
            onChange={(event) => updateField("supportPhone", event.target.value)}
          />
        </FormField>

        <fieldset className="space-y-3">
          <legend className="label">{t("adminDashboard.settings.announcement")}</legend>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={form.noAnnouncement}
              onChange={(event) => setForm({ ...form, noAnnouncement: event.target.checked })}
            />
            {t("adminDashboard.settings.noAnnouncement")}
          </label>
          {!form.noAnnouncement ? (
            <>
              <p className="text-xs text-muted">{t("adminDashboard.settings.bothLanguages")}</p>
              <FormField id="annAr" label={t("adminDashboard.settings.announcement") + " (" + t("adminDashboard.settings.arabic") + ")"} error={errors.announcementAr}>
                <textarea
                  id="annAr"
                  dir="rtl"
                  rows={2}
                  maxLength={300}
                  className="textarea"
                  value={form.announcementAr}
                  onChange={(event) => updateField("announcementAr", event.target.value)}
                />
              </FormField>
              <FormField id="annEn" label={t("adminDashboard.settings.announcement") + " (" + t("adminDashboard.settings.english") + ")"} error={errors.announcementEn}>
                <textarea
                  id="annEn"
                  dir="ltr"
                  rows={2}
                  maxLength={300}
                  className="textarea"
                  value={form.announcementEn}
                  onChange={(event) => updateField("announcementEn", event.target.value)}
                />
              </FormField>
            </>
          ) : null}
        </fieldset>

        <div>
          <p className="label">{t("adminDashboard.settings.preview")}</p>
          {previewText ? (
            <div role="status" className="rounded-xl bg-amber-100 p-3 text-sm text-warning dark:bg-[#3d3010] dark:text-[#f0c36a]">
              {previewText}
            </div>
          ) : (
            <p className="text-sm text-muted">{t("adminDashboard.settings.noPreview")}</p>
          )}
        </div>

        <button type="submit" className="btn-primary" disabled={isSaving}>
          {isSaving ? t("adminDashboard.settings.saving") : t("adminDashboard.settings.save")}
        </button>
      </form>
    </div>
  );
}
