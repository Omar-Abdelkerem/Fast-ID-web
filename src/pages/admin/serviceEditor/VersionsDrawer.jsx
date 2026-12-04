// VersionsDrawer.jsx: modal showing read-only published versions of a service (v1..vN).
// Used only by src/pages/admin/ServiceEditor.jsx.
import { useEffect, useState } from "react";
import { getAdminServiceVersion } from "../../../api/adminServices";
import ErrorMessage from "../../../components/ErrorMessage";
import Modal from "../../../components/Modal";
import Spinner from "../../../components/Spinner";
import { useLanguage } from "../../../context/LanguageContext";
import { formatMoney } from "../../../utils/format";

export default function VersionsDrawer({ isOpen, onClose, serviceId, publishedVersion }) {
  const { language, t, localize } = useLanguage();
  const [selectedVersion, setSelectedVersion] = useState(publishedVersion || 1);
  const [versionData, setVersionData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorCode, setErrorCode] = useState("");

  async function loadVersion(ver) {
    if (!serviceId || !ver) return;
    setIsLoading(true);
    setErrorCode("");
    try {
      const result = await getAdminServiceVersion(serviceId, ver);
      setVersionData(result.data.definition || result.data);
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    if (isOpen && publishedVersion) {
      setSelectedVersion(publishedVersion);
      loadVersion(publishedVersion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, publishedVersion]);

  const versionNumbers = [];
  for (let i = publishedVersion || 0; i >= 1; i = i - 1) versionNumbers.push(i);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t("adminServices.list.columns.version")} size="lg">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {versionNumbers.map((ver) => (
            <button
              key={ver}
              type="button"
              onClick={() => { setSelectedVersion(ver); loadVersion(ver); }}
              className={selectedVersion === ver ? "btn-primary btn-sm" : "btn-secondary btn-sm"}
            >
              v{ver}
            </button>
          ))}
        </div>
        {isLoading ? <Spinner /> : null}
        {errorCode ? <ErrorMessage code={errorCode} onRetry={() => loadVersion(selectedVersion)} /> : null}
        {!isLoading && !errorCode && versionData ? (
          <div className="space-y-2 text-sm">
            <p className="font-bold">{localize(versionData.name)}</p>
            <p className="text-muted">{localize(versionData.description)}</p>
            <p>{t("adminServices.editor.fee")}: <strong>{formatMoney(versionData.fee, language)}</strong> · {t("adminServices.editor.slaDays")}: <strong>{versionData.slaDays}</strong></p>
            <p>{t("adminServices.editor.documents")}: {(versionData.requiredDocuments || []).length} · {t("adminServices.editor.formFields")}: {(versionData.formSchema && versionData.formSchema.fields ? versionData.formSchema.fields.length : 0)}</p>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
