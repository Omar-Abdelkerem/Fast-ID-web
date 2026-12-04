// Credentials.jsx: lists all digital credentials issued to the logged-in citizen (/credentials).
// Shown inside CitizenLayout.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getCredentials } from "../../api/credentials";
import EmptyState from "../../components/EmptyState";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import Spinner from "../../components/Spinner";
import { useLanguage } from "../../context/LanguageContext";
import CredentialCard from "./credentials/CredentialCard";

export default function Credentials() {
  const { t } = useLanguage();
  const [credentials, setCredentials] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState("");

  async function loadCredentials() {
    setIsLoading(true);
    setErrorCode("");
    try {
      const result = await getCredentials();
      setCredentials(result.data || []);
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    loadCredentials();
  }, []);

  return (
    <div>
      <PageHeader title={t("credentials.title")} subtitle={t("credentials.subtitle")} />
      {isLoading ? <Spinner /> : null}
      {errorCode ? <ErrorMessage code={errorCode} onRetry={loadCredentials} /> : null}
      {!isLoading && !errorCode && credentials.length === 0 ? (
        <EmptyState
          title={t("credentials.emptyTitle")}
          text={t("credentials.emptyText")}
          action={<Link to="/applications" className="btn-primary">{t("credentials.emptyAction")}</Link>}
        />
      ) : null}
      <div className="space-y-4">
        {credentials.map((credential) => (
          <CredentialCard key={credential.id} credential={credential} />
        ))}
      </div>
    </div>
  );
}
