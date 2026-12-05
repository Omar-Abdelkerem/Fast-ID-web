// Login.jsx: sign-in form (/login) with email or national ID + password.
// Redirects to /change-password if required, or to the safe "?from=" target / role home.
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import FormField from "../../components/FormField";
import PasswordInput from "../../components/PasswordInput";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { getRedirectAfterLogin } from "../../utils/roles";
import { getErrorText } from "../../utils/validators";
import AuthCard from "./AuthCard";

export default function Login() {
  const { login } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [errorCode, setErrorCode] = useState("");
  const [retryAfter, setRetryAfter] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function validateForm() {
    const found = {};
    const cleanId = identifier.trim();
    if (!cleanId) found.identifier = t("auth.validation.required");
    else if (cleanId.length > 254) found.identifier = t("auth.validation.tooLong");
    if (!password) found.password = t("auth.validation.required");
    else if (password.length > 128) found.password = t("auth.validation.tooLong");
    return found;
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    const found = validateForm();
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    setIsSubmitting(true);
    setErrorCode("");
    try {
      const user = await login(identifier.trim(), password);
      if (user.mustChangePassword) {
        navigate("/change-password", { replace: true });
        return;
      }
      navigate(getRedirectAfterLogin(searchParams.get("from"), user.role), { replace: true });
    } catch (error) {
      setErrorCode(error.code || "UNKNOWN");
      setRetryAfter(error.retryAfter || 0);
    }
    setIsSubmitting(false);
  }

  let errorMessage = errorCode ? getErrorText(errorCode, t, "auth.errors.") : "";
  if (errorCode === "RATE_LIMITED" && retryAfter > 0) {
    errorMessage = t("errors.RATE_LIMITED_WITH_WAIT").replace("{seconds}", String(retryAfter));
  }

  return (
    <AuthCard
      title={t("auth.login.title")}
      subtitle={t("auth.login.subtitle")}
      footer={<>{t("auth.login.noAccount")} <Link to="/register" className="link">{t("auth.login.register")}</Link></>}
    >
      <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
        {errorMessage ? (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-danger dark:bg-[#4a1f24] dark:text-[#ff8a80]">
            {errorMessage}
          </p>
        ) : null}
        <FormField id="identifier" label={t("auth.login.identifier")} error={errors.identifier} hint={t("auth.login.identifierHint")}>
          <input
            id="identifier"
            dir="ltr"
            autoComplete="username"
            className="input text-start"
            value={identifier}
            aria-invalid={errors.identifier ? "true" : undefined}
            onChange={(event) => {
              setIdentifier(event.target.value);
              setErrors({ ...errors, identifier: "" });
            }}
          />
        </FormField>
        <FormField id="password" label={t("auth.login.password")} error={errors.password}>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            value={password}
            hasError={Boolean(errors.password)}
            onChange={(event) => {
              setPassword(event.target.value);
              setErrors({ ...errors, password: "" });
            }}
          />
        </FormField>
        <div className="text-end text-sm">
          <Link to="/forgot-password" className="link">{t("auth.login.forgot")}</Link>
        </div>
        <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting ? t("auth.login.submitting") : t("auth.login.submit")}
        </button>
      </form>
    </AuthCard>
  );
}
