import { ArrowRight, BookOpen, Braces, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import type { CataloguePlugin } from "@/domain/catalogue/contract";
import { formatCategoryLabel } from "@/domain/catalogue/queries";
import { pluginRoutePath } from "@/domain/catalogue/slug";
import { PluginMark } from "@/components/ui/PluginMark";
import { getPluginBenefit } from "../../plugin-summary";
import styles from "./PluginCard.module.css";

const GENERIC_TOPIC_TAGS = new Set([
  "mcp",
  "mcp-apps",
  "mcp-server",
  "mcp-tools",
  "skills",
  "skills-manager",
]);

function displayTags(plugin: CataloguePlugin): readonly string[] {
  const specific = plugin.tags.filter((tag) => !GENERIC_TOPIC_TAGS.has(tag.toLowerCase()));
  if (specific.length > 0) return specific;
  if (plugin.tags.length > 0) return plugin.tags;
  return plugin.categories.map((category) => formatCategoryLabel(category).toLowerCase());
}

function capabilitySummary(plugin: CataloguePlugin): string {
  if (plugin.capabilities.length > 0) {
    return `${plugin.capabilities.length} capabilit${plugin.capabilities.length === 1 ? "y" : "ies"}`;
  }
  if (plugin.skills.length > 0) return "Knowledge package";
  return "No executable tools";
}

/** App-store style plugin summary card linking to the shared detail page. */
export function PluginCard({ plugin }: { readonly plugin: CataloguePlugin }) {
  const primaryCategory =
    plugin.categories.length > 0 && plugin.categories[0]
      ? formatCategoryLabel(plugin.categories[0])
      : "Plugin";
  const allTags = displayTags(plugin);
  const tags = allTags.slice(0, 3);
  const hasMoreTags = allTags.length > tags.length;

  return (
    <article className={styles.card}>
      <Link
        to={pluginRoutePath(plugin.slug)}
        className={styles.link}
        aria-label={`View ${plugin.name} plugin details`}
      >
        <div className={styles.top}>
          <PluginMark plugin={plugin} size="md" />
          <div className={styles.titleBlock}>
            <span className={styles.category}>{primaryCategory}</span>
            <h3 className={styles.title}>{plugin.name}</h3>
          </div>
          <span className={styles.version} aria-label={`Version ${plugin.version}`}>
            v{plugin.version}
          </span>
        </div>

        <p className={styles.description}>{getPluginBenefit(plugin)}</p>

        {tags.length > 0 && (
          <div className={styles.tagRow} aria-label="Tags">
            {tags.map((tag, index) => (
              <span
                key={tag}
                className={`${styles.tag} ${plugin.tags.length === 0 ? styles.tagMuted : ""}`.trim()}
              >
                {plugin.tags.length > 0 ? `#${tag}` : tag}
                {index === tags.length - 1 && hasMoreTags ? "…" : ""}
              </span>
            ))}
          </div>
        )}

        <div className={styles.footer}>
          <div className={styles.stats}>
            <span>
              {plugin.capabilities.length > 0 ? (
                <Braces size={14} aria-hidden="true" />
              ) : (
                <Sparkles size={14} aria-hidden="true" />
              )}
              {capabilitySummary(plugin)}
            </span>
            {plugin.skills.length > 0 && (
              <span>
                <BookOpen size={14} aria-hidden="true" />
                {plugin.skills.length} skill{plugin.skills.length === 1 ? "" : "s"}
              </span>
            )}
          </div>
          <span className={styles.arrow} aria-hidden="true">
            <ArrowRight size={16} />
          </span>
        </div>
      </Link>
    </article>
  );
}
