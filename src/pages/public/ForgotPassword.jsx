// ForgotPassword.jsx: lets a user ask for a password-reset email (/forgot-password).
// Always shows the same neutral confirmation so we never reveal whether an email exists.
import { useState } from "react";
import { Link } from "react-router-dom";
import { forgotPassword } from "../../api/auth";
import FormField from "../../components/FormField";
import { useLanguage } from "../../context/LanguageContext";
import { getErrorText, isValidEmail } from "../../utils/validators";
import AuthCard from "./AuthCard";

export default function ForgotPassword() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [formError, setFormError] = useState("");
  const [isSent, setIsSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleFormSubmit(event) {
    event.preventDefault();
    setFormError("");
    const clean = email.trim();
    if (!clean) {
      setEmailError(t("auth.validation.required"));
      return;
    }
    if (!isValidEmail(clean)) {
      setEmailError(t("auth.validation.email"));
      return;
    }
    setIsSubmitting(true);
    try {
      await forgotPassword(clean);
      setIsSent(true);
    } catch (error) {
      setFormError(getErrorText(error.code, t, "auth.errors."));
    }
    setIsSubmitting(false);
  }

  const backLink = <Link to="/login" className="link">{t("auth.forgot.backToLogin")}</Link>;

  if (isSent) {
    return (
      <AuthCard title={t("auth.forgot.title")} footer={backLink}>
        <p role="status" className="rounded-xl bg-green-100 p-3 text-sm text-success dark:bg-[#17382c] dark:text-[#7fd1a8]">
          {t("auth.forgot.sent")}
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t("auth.forgot.title")} subtitle={t("auth.forgot.subtitle")} footer={backLink}>
      <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
        {formError ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-danger dark:bg-[#4a1f24] dark:text-[#ff8a80]">{formError}</p> : null}
        <FormField id="email" label={t("auth.forgot.email")} error={emailError}>
          <input
            id="email"
            type="email"
            dir="ltr"
            autoComplete="email"
            className="input text-start"
            value={email}
            aria-invalid={emailError ? "true" : undefined}
            onChange={(event) => {
              setEmail(event.target.value);
              setEmailError("");
            }}
          />
        </FormField>
        <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting ? t("auth.forgot.submitting") : t("auth.forgot.submit")}
        </button>
      </form>
    </AuthCard>
  );
}
