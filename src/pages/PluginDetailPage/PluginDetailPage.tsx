import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Puzzle } from "lucide-react";
import { buttonClassName } from "@/components/ui/Button";
import { findPluginBySlug } from "@/domain/catalogue/queries";
import { useCatalogue } from "@/features/catalogue/hooks/useCatalogue";
import { CatalogueError } from "@/features/catalogue/components/CatalogueError";
import { CatalogueLoading } from "@/features/catalogue/components/CatalogueLoading";
import { InstallModal } from "@/features/plugins/components/InstallModal";
import { PluginAtAGlance } from "@/features/plugins/components/PluginAtAGlance";
import { PluginCapabilitySection } from "@/features/plugins/components/PluginCapabilitySection";
import { PluginDependenciesSection } from "@/features/plugins/components/PluginDependenciesSection";
import { PluginDetailHero } from "@/features/plugins/components/PluginDetailHero";
import { PluginExpertiseSection } from "@/features/plugins/components/PluginExpertiseSection";
import { PluginInstallSection } from "@/features/plugins/components/PluginInstallSection";
import { PluginOverviewSection } from "@/features/plugins/components/PluginOverviewSection";
import { PluginPermissionsCard } from "@/features/plugins/components/PluginPermissionsCard";
import styles from "./PluginDetailPage.module.css";

/** Shared not-found panel for an unknown plugin slug. */
function PluginNotFound({ slug }: { readonly slug: string }) {
  const route = `/plugins/${slug}`;
  return (
    <div className={styles.stateWrap}>
      <div className="container">
        <div className={styles.notFound}>
          <span className={styles.iconWrap} aria-hidden="true">
            <Puzzle size={24} />
          </span>
          <span className={styles.eyebrow}>404 · Plugin route</span>
          <h1 className={styles.title}>Plugin not found</h1>
          <p className={styles.text}>
            No plugin in the current generated catalogue matches <code>{route}</code>. The plugin
            may have been removed from the organisation, or the catalogue may need to be refreshed.
          </p>
          <div className={styles.actions}>
            <Link className={buttonClassName("primary", "md")} to="/plugins">
              Browse all plugins
            </Link>
            <Link className={buttonClassName("secondary", "md")} to="/">
              Back to home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Shared plugin detail page driven by the `:slug` route parameter.
 * Every catalogue plugin automatically resolves through this one template.
 */
export function PluginDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { state, retry } = useCatalogue();
  const [installOpen, setInstallOpen] = useState(false);

  useEffect(() => {
    setInstallOpen(false);
  }, [slug]);

  const openInstall = useCallback(() => setInstallOpen(true), []);
  const closeInstall = useCallback(() => setInstallOpen(false), []);

  const plugins = useMemo(() => (state.status === "ready" ? state.catalogue.plugins : []), [state]);
  const plugin = state.status === "ready" ? findPluginBySlug(plugins, slug ?? "") : undefined;
  const pluginsById = useMemo(
    () => new Map(plugins.map((entry) => [entry.id, entry] as const)),
    [plugins],
  );

  if (state.status === "loading") {
    return (
      <div className={styles.stateWrap}>
        <div className="container">
          <CatalogueLoading label="Loading plugin details…" />
        </div>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className={styles.stateWrap}>
        <div className="container">
          <CatalogueError message={state.message} onRetry={retry} />
        </div>
      </div>
    );
  }

  if (!plugin) {
    return <PluginNotFound slug={slug ?? ""} />;
  }

  return (
    <>
      <PluginDetailHero plugin={plugin} onInstall={openInstall} />

      <div className={styles.page}>
        <div className={`container ${styles.contentGrid}`}>
          <div className={styles.mainColumn}>
            <PluginOverviewSection plugin={plugin} />
            <PluginCapabilitySection plugin={plugin} />
            <PluginExpertiseSection plugin={plugin} />
            <PluginDependenciesSection plugin={plugin} pluginsById={pluginsById} />
            <PluginInstallSection plugin={plugin} onOpenInstallDialog={openInstall} />
          </div>

          <div className={styles.asideColumn}>
            <PluginAtAGlance plugin={plugin} />
            <PluginPermissionsCard plugin={plugin} />
          </div>
        </div>
      </div>

      {installOpen && <InstallModal plugin={plugin} onClose={closeInstall} />}
    </>
  );
}
