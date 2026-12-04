// Register.jsx: citizen registration form (/register) with live National ID birth-date & gender preview.
// Validates against the contract rules before sending, and maps server field errors back to inputs.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import FormField from "../../components/FormField";
import PasswordInput from "../../components/PasswordInput";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { formatDate } from "../../utils/format";
import { validateNationalId } from "../../utils/nationalId";
import { getRoleHome } from "../../utils/roles";
import { checkPassword, getErrorText, getServerFieldErrors, isValidEmail, isValidFullName, isValidPhone, normalizePhone } from "../../utils/validators";
import AuthCard from "./AuthCard";

function validateRegisterForm(form, t) {
  const found = {};
  if (!isValidFullName(form.fullName)) found.fullName = t("auth.validation.fullName");
  if (!validateNationalId(form.nationalId.trim()).valid) found.nationalId = t("auth.validation.nationalId");
  if (!form.email.trim()) found.email = t("auth.validation.required");
  else if (!isValidEmail(form.email)) found.email = t("auth.validation.email");
  if (!isValidPhone(form.phone)) found.phone = t("auth.validation.phone");
  const passProblem = checkPassword(form.password, form.email, form.nationalId);
  if (passProblem) found.password = t("auth.validation." + passProblem);
  if (form.confirmPassword !== form.password) found.confirmPassword = t("auth.validation.passwordMismatch");
  if (!form.acceptTerms) found.acceptTerms = t("auth.validation.acceptTerms");
  return found;
}

export default function Register() {
  const { register } = useAuth();
  const { language, t } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "", nationalId: "", email: "", phone: "",
    password: "", confirmPassword: "", preferredLanguage: language, acceptTerms: false,
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleInputChange(event) {
    const name = event.target.name;
    const value = event.target.type === "checkbox" ? event.target.checked : event.target.value;
    setForm({ ...form, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: "" });
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    setFormError("");
    const found = validateRegisterForm(form, t);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    setIsSubmitting(true);
    try {
      const user = await register({
        fullName: form.fullName.trim().replace(/\s+/g, " "),
        nationalId: form.nationalId.trim(),
        email: form.email.trim(),
        phone: normalizePhone(form.phone),
        password: form.password,
        preferredLanguage: form.preferredLanguage,
        acceptTerms: form.acceptTerms,
      });
      toast.success(t("auth.register.success"));
      navigate(getRoleHome(user.role), { replace: true });
    } catch (error) {
      const serverFields = getServerFieldErrors(error);
      const translated = {};
      for (const [key, code] of Object.entries(serverFields)) translated[key] = getErrorText(code, t, "auth.errors.");
      setErrors(translated);
      if (Object.keys(translated).length === 0 || error.code !== "VALIDATION_ERROR") {
        setFormError(getErrorText(error.code, t, "auth.errors."));
      }
    }
    setIsSubmitting(false);
  }

  const derived = validateNationalId(form.nationalId.trim());

  return (
    <AuthCard
      title={t("auth.register.title")}
      subtitle={t("auth.register.subtitle")}
      footer={<>{t("auth.register.haveAccount")} <Link to="/login" className="link">{t("auth.register.login")}</Link></>}
    >
      <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
        {formError ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-danger dark:bg-[#4a1f24] dark:text-[#ff8a80]">{formError}</p> : null}
        <FormField id="fullName" label={t("auth.register.fullName")} error={errors.fullName} hint={t("auth.register.fullNameHint")} required>
          <input id="fullName" name="fullName" autoComplete="name" className="input" value={form.fullName} onChange={handleInputChange} aria-invalid={errors.fullName ? "true" : undefined} />
        </FormField>
        <FormField id="nationalId" label={t("auth.register.nationalId")} error={errors.nationalId} hint={t("auth.register.nationalIdHint")} required>
          <input id="nationalId" name="nationalId" dir="ltr" inputMode="numeric" maxLength={14} className="input text-start" value={form.nationalId} onChange={handleInputChange} aria-invalid={errors.nationalId ? "true" : undefined} />
        </FormField>
        {derived.valid ? (
          <p className="rounded-xl bg-beige p-2 text-xs dark:bg-[#232963]">
            {t("auth.register.derived").replace("{birthDate}", formatDate(derived.birthDate, language)).replace("{gender}", t("auth.gender." + derived.gender))}
          </p>
        ) : null}
        <FormField id="email" label={t("auth.register.email")} error={errors.email} required>
          <input id="email" name="email" type="email" dir="ltr" autoComplete="email" className="input text-start" value={form.email} onChange={handleInputChange} aria-invalid={errors.email ? "true" : undefined} />
        </FormField>
        <FormField id="phone" label={t("auth.register.phone")} error={errors.phone} hint={t("auth.register.phoneHint")} required>
          <input id="phone" name="phone" type="tel" dir="ltr" autoComplete="tel" className="input text-start" value={form.phone} onChange={handleInputChange} aria-invalid={errors.phone ? "true" : undefined} />
        </FormField>
        <FormField id="password" label={t("auth.register.password")} error={errors.password} hint={t("auth.register.passwordHint")} required>
          <PasswordInput id="password" name="password" autoComplete="new-password" value={form.password} onChange={handleInputChange} hasError={Boolean(errors.password)} />
        </FormField>
        <FormField id="confirmPassword" label={t("auth.register.confirmPassword")} error={errors.confirmPassword} required>
          <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" value={form.confirmPassword} onChange={handleInputChange} hasError={Boolean(errors.confirmPassword)} />
        </FormField>
        <FormField id="preferredLanguage" label={t("auth.register.language")}>
          <select id="preferredLanguage" name="preferredLanguage" className="select" value={form.preferredLanguage} onChange={handleInputChange}>
            <option value="ar">العربية</option>
            <option value="en">English</option>
          </select>
        </FormField>
        <div>
          <label className="flex items-start gap-2 text-sm">
            <input name="acceptTerms" type="checkbox" className="mt-1" checked={form.acceptTerms} onChange={handleInputChange} />
            {t("auth.register.acceptTerms")}
          </label>
          {errors.acceptTerms ? <p className="field-error" role="alert">{errors.acceptTerms}</p> : null}
        </div>
        <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting ? t("auth.register.submitting") : t("auth.register.submit")}
        </button>
      </form>
    </AuthCard>
  );
}
