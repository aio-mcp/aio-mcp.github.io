import { ArrowUpRight, BookOpen, Terminal } from "lucide-react";
import { Link } from "react-router-dom";
import type { CataloguePlugin } from "@/domain/catalogue/contract";
import { formatCategoryLabel } from "@/domain/catalogue/queries";
import { formatDate } from "@/lib/format";
import { Button, buttonClassName } from "@/components/ui/Button";
import { GitHubIcon } from "@/components/ui/GitHubIcon";
import { PluginMark } from "@/components/ui/PluginMark";
import { getPluginBenefit } from "../../plugin-summary";
import styles from "./PluginDetailHero.module.css";

/** Props for the plugin detail header. */
export interface PluginDetailHeroProps {
  readonly plugin: CataloguePlugin;
  readonly onInstall: () => void;
}

/** App-store style header with identity, actions and pinned commit hint. */
export function PluginDetailHero({ plugin, onInstall }: PluginDetailHeroProps) {
  const primaryCategory =
    plugin.categories.length > 0 && plugin.categories[0]
      ? formatCategoryLabel(plugin.categories[0])
      : "Plugin";
  const displayTags =
    plugin.tags.length > 0
      ? plugin.tags.slice(0, 7).map((tag) => `#${tag}`)
      : plugin.categories.slice(0, 5).map((category) => formatCategoryLabel(category));

  return (
    <section className={styles.hero}>
      <div className="container">
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to="/plugins">Plugins</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{plugin.name}</span>
        </nav>

        <div className={styles.heroGrid}>
          <div className={styles.identity}>
            <PluginMark plugin={plugin} size="xl" />
            <div className={styles.heading}>
              <div className={styles.kickerRow}>
                <span className={styles.category}>{primaryCategory}</span>
                <span className={styles.version}>v{plugin.version}</span>
                {plugin.repository.archived && <span className={styles.archived}>Archived</span>}
              </div>
              <h1 className={styles.title}>{plugin.name}</h1>
              <p className={styles.description}>{getPluginBenefit(plugin)}</p>

              <div className={styles.metaRow}>
                <span>Published by {plugin.publisher}</span>
                <span className={styles.metaDot} aria-hidden="true" />
                <span>Updated {formatDate(plugin.lastUpdated)}</span>
                <span className={styles.metaDot} aria-hidden="true" />
                <span>{plugin.repository.fullName}</span>
              </div>

              {displayTags.length > 0 && (
                <ul className={styles.tagList} aria-label="Tags and categories">
                  {displayTags.map((tag) => (
                    <li
                      key={tag}
                      className={`${styles.tag} ${plugin.tags.length === 0 ? styles.tagMuted : ""}`.trim()}
                    >
                      {tag}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className={styles.actions}>
            <Button size="lg" onClick={onInstall} aria-haspopup="dialog">
              <Terminal size={18} aria-hidden="true" />
              Install plugin
            </Button>
            <a
              className={buttonClassName("secondary", "lg")}
              href={plugin.repository.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <GitHubIcon size={18} />
              View source
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
            {plugin.docsUrl && (
              <a
                className={buttonClassName("ghost", "md")}
                href={plugin.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <BookOpen size={16} aria-hidden="true" />
                Documentation
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            )}
            <span className={styles.hint}>
              Installs commit <code>{plugin.repository.commitSha.slice(0, 10)}</code>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
