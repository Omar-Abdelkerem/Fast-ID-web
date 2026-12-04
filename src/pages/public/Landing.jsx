// Landing.jsx: the home page (/) with hero banner, 4-step guide and 3 featured services.
// Shown inside PublicLayout for both visitors and signed-in users.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getServices } from "../../api/services";
import Spinner from "../../components/Spinner";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { getRoleHome } from "../../utils/roles";
import ServiceCard from "./ServiceCard";

const steps = [
  { key: "apply", icon: "edit_document" },
  { key: "review", icon: "fact_check" },
  { key: "issue", icon: "badge" },
  { key: "delivered", icon: "local_shipping" },
];

export default function Landing() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [featured, setFeatured] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  async function loadFeatured() {
    setIsLoading(true);
    setHasError(false);
    try {
      const result = await getServices();
      setFeatured((result.data || []).slice(0, 3));
    } catch {
      setHasError(true);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    loadFeatured();
  }, []);

  const startLink = user ? getRoleHome(user.role) : "/register";

  return (
    <div className="space-y-12">
      <section className="rounded-3xl bg-gradient-to-br from-[#232963] to-[#4966F0] p-8 text-white md:p-12">
        <p className="mb-2 text-sm opacity-80">{t("catalog.landing.tagline")}</p>
        <h1 className="font-heading text-3xl font-bold md:text-5xl">{t("catalog.landing.title")}</h1>
        <p className="mt-3 max-w-xl text-lg opacity-90">{t("catalog.landing.promise")}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to={startLink} className="btn bg-white text-espresso hover:opacity-90">{t("catalog.landing.getStarted")}</Link>
          <Link to="/services" className="btn border-2 border-white text-white hover:bg-white/10">{t("catalog.landing.browse")}</Link>
        </div>
      </section>

      <section aria-labelledby="how-title">
        <h2 id="how-title" className="page-title mb-4">{t("catalog.landing.howTitle")}</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li key={step.key} className="card flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-beige text-terracotta-dark dark:bg-[#232963] dark:text-[#8da0ff]">
                <span className="material-icons" aria-hidden="true">{step.icon}</span>
              </span>
              <div>
                <p className="text-xs text-muted">{t("catalog.landing.step").replace("{number}", index + 1)}</p>
                <p className="font-bold">{t("catalog.landing.steps." + step.key + ".title")}</p>
                <p className="text-sm text-muted">{t("catalog.landing.steps." + step.key + ".text")}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="featured-title">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="featured-title" className="page-title">{t("catalog.landing.featured")}</h2>
          <Link to="/services" className="link text-sm">{t("catalog.landing.allServices")}</Link>
        </div>
        {isLoading ? <Spinner /> : null}
        {hasError ? <p role="alert" className="text-sm text-danger">{t("catalog.landing.loadError")}</p> : null}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((service) => (
            <ServiceCard key={service.id} service={service} />
          ))}
        </div>
      </section>
    </div>
  );
}
