// Services.jsx: public services catalog (/services) with category buttons and client-side search.
// Shown inside PublicLayout.
import { useEffect, useState } from "react";
import { getServices } from "../../api/services";
import EmptyState from "../../components/EmptyState";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import Spinner from "../../components/Spinner";
import { useLanguage } from "../../context/LanguageContext";
import ServiceCard from "./ServiceCard";

const categories = ["", "IDENTITY", "LICENSE", "CIVIL_RECORD", "OTHER"];

export default function Services() {
  const { t, localize } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState("");
  const [searchText, setSearchText] = useState("");
  const [services, setServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState("");

  async function loadServices() {
    setIsLoading(true);
    setErrorCode("");
    try {
      const result = await getServices(selectedCategory);
      setServices(result.data || []);
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    loadServices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory]);

  const query = searchText.trim().toLowerCase();
  const visibleServices = services.filter(
    (service) => !query || localize(service.name).toLowerCase().includes(query)
  );

  return (
    <div>
      <PageHeader title={t("catalog.catalog.title")} subtitle={t("catalog.catalog.subtitle")} />

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div role="group" aria-label={t("catalog.catalog.category")} className="flex flex-wrap gap-2">
          {categories.map((value) => (
            <button
              key={value || "all"}
              type="button"
              aria-pressed={selectedCategory === value}
              onClick={() => setSelectedCategory(value)}
              className={selectedCategory === value ? "btn-primary btn-sm" : "btn-secondary btn-sm"}
            >
              {value ? t("catalog.category." + value) : t("catalog.catalog.all")}
            </button>
          ))}
        </div>
        <div className="ms-auto w-full sm:w-64">
          <label htmlFor="service-search" className="label">{t("catalog.catalog.search")}</label>
          <input id="service-search" className="input" value={searchText} onChange={(event) => setSearchText(event.target.value)} />
        </div>
      </div>

      {isLoading ? <Spinner /> : null}
      {errorCode ? <ErrorMessage code={errorCode} onRetry={loadServices} /> : null}
      {!isLoading && !errorCode && visibleServices.length === 0 ? (
        <EmptyState title={t("catalog.catalog.emptyTitle")} text={t("catalog.catalog.emptyText")} />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleServices.map((service) => (
          <ServiceCard key={service.id} service={service} />
        ))}
      </div>
    </div>
  );
}
