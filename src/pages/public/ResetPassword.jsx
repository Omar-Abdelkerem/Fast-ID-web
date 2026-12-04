// ResetPassword.jsx: completes a password reset using the ?token=... query parameter (/reset-password).
// Shows an error card if the token is missing or rejected by the server.
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { resetPassword } from "../../api/auth";
import FormField from "../../components/FormField";
import PasswordInput from "../../components/PasswordInput";
import { useLanguage } from "../../context/LanguageContext";
import { checkPassword, getErrorText } from "../../utils/validators";
import AuthCard from "./AuthCard";

export default function ResetPassword() {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [isTokenInvalid, setIsTokenInvalid] = useState(false);
  const [formError, setFormError] = useState("");
  const [isDone, setIsDone] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleFormSubmit(event) {
    event.preventDefault();
    setFormError("");
    const found = {};
    const passProblem = checkPassword(newPassword);
    if (passProblem) found.newPassword = t("auth.validation." + passProblem);
    if (confirmPassword !== newPassword) found.confirmPassword = t("auth.validation.passwordMismatch");
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    setIsSubmitting(true);
    try {
      await resetPassword(token, newPassword);
      setIsDone(true);
    } catch (error) {
      if (error.code === "INVALID_RESET_TOKEN") setIsTokenInvalid(true);
      else setFormError(getErrorText(error.code, t, "auth.errors."));
    }
    setIsSubmitting(false);
  }

  if (!token || isTokenInvalid) {
    return (
      <AuthCard title={t("auth.reset.title")}>
        <p role="alert" className="mb-4 text-sm">
          {t(isTokenInvalid ? "auth.reset.invalidToken" : "auth.reset.missingToken")}
        </p>
        <Link to="/forgot-password" className="btn-primary w-full">{t("auth.reset.requestNew")}</Link>
      </AuthCard>
    );
  }

  if (isDone) {
    return (
      <AuthCard title={t("auth.reset.title")}>
        <p role="status" className="mb-4 rounded-xl bg-green-100 p-3 text-sm text-success dark:bg-[#17382c] dark:text-[#7fd1a8]">
          {t("auth.reset.success")}
        </p>
        <Link to="/login" className="btn-primary w-full">{t("auth.reset.goToLogin")}</Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t("auth.reset.title")} subtitle={t("auth.reset.subtitle")}>
      <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
        {formError ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-danger dark:bg-[#4a1f24] dark:text-[#ff8a80]">{formError}</p> : null}
        <FormField id="newPassword" label={t("auth.reset.newPassword")} error={errors.newPassword} hint={t("auth.register.passwordHint")}>
          <PasswordInput
            id="newPassword"
            name="newPassword"
            autoComplete="new-password"
            value={newPassword}
            hasError={Boolean(errors.newPassword)}
            onChange={(event) => {
              setNewPassword(event.target.value);
              setErrors({ ...errors, newPassword: "" });
            }}
          />
        </FormField>
        <FormField id="confirmPassword" label={t("auth.register.confirmPassword")} error={errors.confirmPassword}>
          <PasswordInput
            id="confirmPassword"
            name="confirmPassword"
            autoComplete="new-password"
            value={confirmPassword}
            hasError={Boolean(errors.confirmPassword)}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              setErrors({ ...errors, confirmPassword: "" });
            }}
          />
        </FormField>
        <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting ? t("auth.reset.submitting") : t("auth.reset.submit")}
        </button>
      </form>
    </AuthCard>
  );
}
