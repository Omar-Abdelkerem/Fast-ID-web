// Profile.jsx: shows the logged-in user's account info (/profile) and lets them edit phone & language.
// Works for CITIZEN, ADMIN and AGENT inside RoleLayout.
import { useState } from "react";
import { Link } from "react-router-dom";
import { updateProfile } from "../../api/auth";
import FormField from "../../components/FormField";
import PageHeader from "../../components/PageHeader";
import Spinner from "../../components/Spinner";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { formatDate } from "../../utils/format";
import { getErrorText, isValidPhone, normalizePhone } from "../../utils/validators";

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const toast = useToast();

  const [phone, setPhone] = useState(user ? user.phone : "");
  const [preferredLanguage, setPreferredLanguage] = useState(user ? user.preferredLanguage : language);
  const [phoneError, setPhoneError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  if (!user) return <Spinner />;

  async function handleFormSubmit(event) {
    event.preventDefault();
    if (!isValidPhone(phone)) {
      setPhoneError(t("auth.validation.phone"));
      return;
    }
    const changes = {};
    const cleanPhone = normalizePhone(phone);
    if (cleanPhone !== user.phone) changes.phone = cleanPhone;
    if (preferredLanguage !== user.preferredLanguage) changes.preferredLanguage = preferredLanguage;
    if (Object.keys(changes).length === 0) {
      toast.info(t("auth.profile.noChanges"));
      return;
    }

    setIsSaving(true);
    try {
      await updateProfile(changes);
      await refreshUser();
      if (changes.preferredLanguage) setLanguage(changes.preferredLanguage);
      toast.success(t("auth.profile.saved"));
    } catch (error) {
      toast.error(getErrorText(error.code, t, "auth.errors."));
    }
    setIsSaving(false);
  }

  const readOnlyRows = [
    [t("auth.profile.fullName"), user.fullName],
    [t("auth.profile.email"), user.email],
    [t("auth.profile.role"), t("roles." + user.role)],
  ];
  if (user.role === "CITIZEN") {
    readOnlyRows.push(
      [t("auth.profile.nationalId"), user.nationalId],
      [t("auth.profile.birthDate"), formatDate(user.birthDate, language)],
      [t("auth.profile.gender"), user.gender ? t("auth.gender." + user.gender) : "—"]
    );
  }
  if (user.role === "AGENT") readOnlyRows.push([t("auth.profile.governorate"), user.governorate]);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={t("auth.profile.title")} subtitle={t("auth.profile.subtitle")} />

      <section className="card mb-4">
        <dl className="grid gap-3 sm:grid-cols-2">
          {readOnlyRows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="font-semibold" dir="auto">{value || "—"}</dd>
            </div>
          ))}
        </dl>
      </section>

      <form onSubmit={handleFormSubmit} noValidate className="card space-y-4">
        <h2 className="font-bold">{t("auth.profile.editable")}</h2>
        <FormField id="profile-phone" label={t("auth.profile.phone")} error={phoneError}>
          <input
            id="profile-phone"
            type="tel"
            dir="ltr"
            autoComplete="tel"
            className="input text-start"
            value={phone}
            onChange={(event) => { setPhone(event.target.value); setPhoneError(""); }}
          />
        </FormField>
        <FormField id="profile-lang" label={t("auth.profile.language")}>
          <select id="profile-lang" className="select" value={preferredLanguage} onChange={(e) => setPreferredLanguage(e.target.value)}>
            <option value="ar">العربية</option>
            <option value="en">English</option>
          </select>
        </FormField>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn-primary" disabled={isSaving}>
            {isSaving ? t("auth.profile.saving") : t("auth.profile.save")}
          </button>
          <Link to="/change-password" className="link text-sm">{t("auth.profile.changePassword")}</Link>
        </div>
      </form>
    </div>
  );
}
