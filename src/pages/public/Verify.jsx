// Verify.jsx: lets anyone paste a verification link/token or scan a QR code (/verify).
// Sends the user to /verify/:qrToken to check the credential.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import FormField from "../../components/FormField";
import PageHeader from "../../components/PageHeader";
import QrScannerBox from "../../components/QrScannerBox";
import { useLanguage } from "../../context/LanguageContext";

// Takes either a full link (https://.../verify/tok_123) or a bare token and returns the token.
function extractToken(rawText) {
  const clean = rawText.trim().split(/[?#]/)[0].replace(/\/+$/, "");
  return clean.split("/").pop() || "";
}

export default function Verify() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [inputText, setInputText] = useState("");
  const [errorText, setErrorText] = useState("");

  function goToResult(rawValue) {
    const token = extractToken(rawValue);
    if (!token) {
      setErrorText(t("verify.enter.required"));
      return;
    }
    navigate("/verify/" + encodeURIComponent(token));
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    goToResult(inputText);
  }

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title={t("verify.enter.title")} subtitle={t("verify.enter.subtitle")} />
      <form onSubmit={handleFormSubmit} noValidate className="card space-y-4">
        <FormField id="verify-code" label={t("verify.enter.label")} error={errorText} hint={t("verify.enter.hint")}>
          <input
            id="verify-code"
            dir="ltr"
            className="input text-start"
            value={inputText}
            onChange={(event) => {
              setInputText(event.target.value);
              setErrorText("");
            }}
            aria-invalid={errorText ? "true" : undefined}
          />
        </FormField>
        <button type="submit" className="btn-primary w-full">{t("verify.enter.submit")}</button>
        <div className="border-t border-line pt-4 dark:border-[#2f3670]">
          <QrScannerBox onScan={goToResult} />
        </div>
      </form>
    </div>
  );
}
