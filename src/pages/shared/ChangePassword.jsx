// ChangePassword.jsx: voluntary or forced first-login password change (/change-password).
// Refreshes the user and sends them to their role home once the password is updated.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { changePassword } from "../../api/auth";
import FormField from "../../components/FormField";
import PasswordInput from "../../components/PasswordInput";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { getRoleHome } from "../../utils/roles";
import { checkPassword, getErrorText } from "../../utils/validators";

export default function ChangePassword() {
  const { user, refreshUser } = useAuth();
  const { t } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function validateForm() {
    const found = {};
    if (!currentPassword) found.currentPassword = t("auth.validation.required");
    const passProblem = checkPassword(newPassword);
    if (passProblem) found.newPassword = t("auth.validation." + passProblem);
    else if (newPassword === currentPassword) found.newPassword = t("auth.validation.passwordSame");
    if (confirmPassword !== newPassword) found.confirmPassword = t("auth.validation.passwordMismatch");
    return found;
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    setFormError("");
    const found = validateForm();
    if (Object.keys(found).length > 0) { setErrors(found); return; }

    setIsSubmitting(true);
    try {
      await changePassword(currentPassword, newPassword);
      const fresh = await refreshUser();
      toast.success(t("auth.change.success"));
      navigate(getRoleHome(fresh ? fresh.role : user.role), { replace: true });
    } catch (error) {
      if (error.code === "INVALID_CURRENT_PASSWORD" || error.code === "INVALID_CREDENTIALS") {
        setErrors({ currentPassword: getErrorText("INVALID_CURRENT_PASSWORD", t, "auth.errors.") });
      } else if (error.code === "PASSWORD_UNCHANGED" || error.code === "PASSWORD_SAME_AS_CURRENT") {
        setErrors({ newPassword: getErrorText("PASSWORD_UNCHANGED", t, "auth.errors.") });
      } else {
        setFormError(getErrorText(error.code, t, "auth.errors."));
      }
    }
    setIsSubmitting(false);
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="card space-y-5">
        <h1 className="page-title">{t("auth.change.title")}</h1>
        {user && user.mustChangePassword ? (
          <p role="status" className="rounded-xl bg-amber-100 p-3 text-sm text-warning dark:bg-[#3d3010] dark:text-[#f0c36a]">
            {t("auth.change.mustChange")}
          </p>
        ) : null}
        <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
          {formError ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-danger dark:bg-[#4a1f24] dark:text-[#ff8a80]">{formError}</p> : null}
          <FormField id="currentPassword" label={t("auth.change.currentPassword")} error={errors.currentPassword}>
            <PasswordInput id="currentPassword" name="currentPassword" autoComplete="current-password" value={currentPassword} hasError={Boolean(errors.currentPassword)} onChange={(e) => { setCurrentPassword(e.target.value); setErrors({ ...errors, currentPassword: "" }); }} />
          </FormField>
          <FormField id="newPassword" label={t("auth.change.newPassword")} error={errors.newPassword} hint={t("auth.register.passwordHint")}>
            <PasswordInput id="newPassword" name="newPassword" autoComplete="new-password" value={newPassword} hasError={Boolean(errors.newPassword)} onChange={(e) => { setNewPassword(e.target.value); setErrors({ ...errors, newPassword: "" }); }} />
          </FormField>
          <FormField id="confirmPassword" label={t("auth.register.confirmPassword")} error={errors.confirmPassword}>
            <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" value={confirmPassword} hasError={Boolean(errors.confirmPassword)} onChange={(e) => { setConfirmPassword(e.target.value); setErrors({ ...errors, confirmPassword: "" }); }} />
          </FormField>
          <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>
            {isSubmitting ? t("auth.change.submitting") : t("auth.change.submit")}
          </button>
        </form>
      </div>
    </div>
  );
}
