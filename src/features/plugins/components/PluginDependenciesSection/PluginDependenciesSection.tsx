import { Layers3 } from "lucide-react";
import { Link } from "react-router-dom";
import type { CataloguePlugin } from "@/domain/catalogue/contract";
import { pluginRoutePath } from "@/domain/catalogue/slug";
import { PluginMark } from "@/components/ui/PluginMark";
import { PluginPanel } from "../PluginPanel";
import styles from "./PluginDependenciesSection.module.css";

/** Props for the dependency panel. */
export interface PluginDependenciesSectionProps {
  readonly plugin: CataloguePlugin;
  /** Catalogue lookup used to link dependencies that are present in the catalogue. */
  readonly pluginsById: ReadonlyMap<string, CataloguePlugin>;
}

/** Lists plugin dependencies declared by the manifest, linking known catalogue entries. */
export function PluginDependenciesSection({ plugin, pluginsById }: PluginDependenciesSectionProps) {
  return (
    <PluginPanel
      title="Dependencies"
      headingId="plugin-dependencies-heading"
      icon={<Layers3 size={18} />}
      badge={`${plugin.dependencies.length} declared`}
      lead="Other AIO-MCP plugins referenced by this manifest. Required dependencies enable composition; optional dependencies add functionality when they are also installed."
    >
      {plugin.dependencies.length > 0 ? (
        <ul className={styles.dependencyList}>
          {plugin.dependencies.map((dependency) => {
            const resolved = pluginsById.get(dependency.id);
            return (
              <li
                key={`${dependency.id}@${dependency.version}:${String(dependency.optional)}`}
                className={styles.dependencyItem}
              >
                {resolved ? (
                  <Link
                    className={styles.dependencyLink}
                    to={pluginRoutePath(resolved.slug)}
                    title={dependency.id}
                  >
                    <PluginMark plugin={resolved} size="sm" />
                    <span>{resolved.name}</span>
                  </Link>
                ) : (
                  <span className={styles.dependencyId}>{dependency.id}</span>
                )}
                <span className={styles.dependencyMeta}>
                  <span className={styles.metaPill}>{dependency.version}</span>
                  <span
                    className={`${styles.metaPill} ${dependency.optional ? styles.optionalPill : ""}`.trim()}
                  >
                    {dependency.optional ? "optional" : "required"}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={styles.emptyNote}>
          This plugin is self-contained and declares no plugin dependencies.
        </p>
      )}
    </PluginPanel>
  );
}
