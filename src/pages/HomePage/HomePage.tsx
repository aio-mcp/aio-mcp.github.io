import { getCatalogueStats } from "@/domain/catalogue/queries";
import { useCatalogue } from "@/features/catalogue/hooks/useCatalogue";
import { CatalogueError } from "@/features/catalogue/components/CatalogueError";
import { CatalogueLoading } from "@/features/catalogue/components/CatalogueLoading";
import { DocsCallout } from "@/features/home/components/DocsCallout";
import { FeatureGrid } from "@/features/home/components/FeatureGrid";
import { FeaturedPlugins } from "@/features/home/components/FeaturedPlugins";
import { HomeHero } from "@/features/home/components/HomeHero";
import { HomeStats } from "@/features/home/components/HomeStats";
import { OrchestrationFlow } from "@/features/home/components/OrchestrationFlow";
import { UseCases } from "@/features/home/components/UseCases";
import styles from "./HomePage.module.css";

/** Landing page composing independent home sections around the catalogue. */
export function HomePage() {
  const { state, retry } = useCatalogue();
  const plugins = state.status === "ready" ? state.catalogue.plugins : [];
  const stats = state.status === "ready" ? getCatalogueStats(state.catalogue) : null;

  return (
    <div>
      <HomeHero plugins={plugins} stats={stats} />

      {state.status === "ready" && stats && <HomeStats stats={stats} />}

      {state.status === "loading" && (
        <div className={`container ${styles.status}`}>
          <CatalogueLoading label="Loading live plugin data…" />
        </div>
      )}

      {state.status === "error" && (
        <div className={`container ${styles.status}`}>
          <CatalogueError message={state.message} onRetry={retry} />
        </div>
      )}

      <OrchestrationFlow />

      <UseCases />

      {state.status === "ready" && <FeaturedPlugins plugins={plugins} />}

      <FeatureGrid />

      <DocsCallout />
    </div>
  );
}
