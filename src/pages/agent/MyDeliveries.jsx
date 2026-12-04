// MyDeliveries.jsx: agent's assigned deliveries (/agent/deliveries) with Active, Failed and Delivered tabs.
// Mobile-first card layout with large tap targets.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAgentDeliveries } from "../../api/agentDeliveries";
import { getGovernorates } from "../../api/reference";
import EmptyState from "../../components/EmptyState";
import ErrorMessage from "../../components/ErrorMessage";
import PageHeader from "../../components/PageHeader";
import Pagination from "../../components/Pagination";
import Spinner from "../../components/Spinner";
import StatusBadge from "../../components/StatusBadge";
import { useLanguage } from "../../context/LanguageContext";

const tabs = {
  active: "ASSIGNED,OUT_FOR_DELIVERY",
  failed: "FAILED_ATTEMPT",
  delivered: "DELIVERED",
};

export default function MyDeliveries() {
  const { t, localize } = useLanguage();
  const [tab, setTab] = useState("active");
  const [page, setPage] = useState(1);
  const [deliveries, setDeliveries] = useState([]);
  const [meta, setMeta] = useState(null);
  const [governorates, setGovernorates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState("");

  async function loadDeliveries() {
    setIsLoading(true);
    setErrorCode("");
    try {
      const result = await getAgentDeliveries({ status: tabs[tab], page: page, pageSize: 20, sort: "assignedAt" });
      setDeliveries(result.data || []);
      setMeta(result.meta || null);
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    getGovernorates().then((res) => setGovernorates(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadDeliveries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, page]);

  function getGovName(code) {
    const found = governorates.find((item) => item.code === code);
    return found ? localize(found.name) : code || "";
  }

  return (
    <div>
      <PageHeader title={t("agent.list.title")} />

      <div role="tablist" aria-label={t("agent.list.title")} className="mb-4 grid grid-cols-3 gap-2">
        {Object.keys(tabs).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => { setTab(key); setPage(1); }}
            className={"min-h-[48px] text-sm " + (tab === key ? "btn-primary" : "btn-secondary")}
          >
            {t("agent.tabs." + key)}
          </button>
        ))}
      </div>

      {isLoading ? <Spinner /> : null}
      {errorCode ? <ErrorMessage code={errorCode} onRetry={loadDeliveries} /> : null}
      {!isLoading && !errorCode && deliveries.length === 0 ? (
        <EmptyState title={t("agent.empty." + tab + ".title")} text={t("agent.empty." + tab + ".text")} />
      ) : null}

      <ul className="space-y-3">
        {deliveries.map((item) => {
          const addr = item.address || item.deliveryAddress || {};
          return (
            <li key={item.id}>
              <Link to={"/agent/deliveries/" + item.id} className="card block min-h-[64px] transition-shadow hover:shadow-md">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold">{item.recipientName}</p>
                    <p dir="ltr" className="text-start text-xs text-muted">{item.applicationNumber}</p>
                    <p className="mt-1 text-sm">{getGovName(addr.governorate)} · {addr.city}</p>
                  </div>
                  <StatusBadge kind="delivery" value={item.status} />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      <Pagination meta={meta} onPageChange={setPage} />
    </div>
  );
}
