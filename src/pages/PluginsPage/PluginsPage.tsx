import { Link } from "react-router-dom";
import { CatalogueError } from "@/features/catalogue/components/CatalogueError";
import { CatalogueLoading } from "@/features/catalogue/components/CatalogueLoading";
import { useCatalogue } from "@/features/catalogue/hooks/useCatalogue";
import { PluginCatalogueView } from "@/features/plugins/components/PluginCatalogueView";
import { getCatalogueStats } from "@/domain/catalogue/queries";
import { formatCount } from "@/lib/format";
import styles from "./PluginsPage.module.css";

/** Catalogue route: header, summary stats and generated plugin grid. */
export function PluginsPage() {
  const { state, retry } = useCatalogue();
  const stats = state.status === "ready" ? getCatalogueStats(state.catalogue) : null;

  return (
    <div>
      <section className={styles.hero}>
        <div className={`container ${styles.heroInner}`}>
          <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Plugins</span>
          </nav>

          <span className={styles.eyebrow}>
            <span className={styles.eyebrowDot} aria-hidden="true" />
            Plugin catalogue
          </span>
          <h1 className={styles.title}>
            Find the right <span className={styles.titleAccent}>intelligence</span> for the task.
          </h1>
          <p className={styles.lede}>
            Every entry is generated from the live aio-mcp organisation. Search by name, description
            or tag, filter by capability area, and open any plugin for installation details.
          </p>

          {stats && (
            <div className={styles.summary} aria-label="Catalogue summary">
              <span className={styles.summaryItem}>
                <strong>{formatCount(stats.pluginCount)}</strong> plugins
              </span>
              <span className={styles.summaryItem}>
                <strong>{formatCount(stats.repositoryCount)}</strong> repositories
              </span>
              <span className={styles.summaryItem}>
                <strong>{formatCount(stats.capabilityCount)}</strong> capabilities
              </span>
              <span className={styles.summaryItem}>
                <strong>{formatCount(stats.skillCount)}</strong> skills
              </span>
            </div>
          )}
        </div>
      </section>

      <section className={styles.catalogue} aria-label="Plugin results">
        <div className="container">
          {state.status === "loading" && <CatalogueLoading />}
          {state.status === "error" && <CatalogueError message={state.message} onRetry={retry} />}
          {state.status === "ready" && <PluginCatalogueView plugins={state.catalogue.plugins} />}
        </div>
      </section>
    </div>
  );
}
