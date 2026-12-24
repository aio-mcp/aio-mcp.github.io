import { ArrowRight, BookOpen } from "lucide-react";
import { Link } from "react-router-dom";
import type { CataloguePlugin } from "@/domain/catalogue/contract";
import type { CatalogueStats } from "@/domain/catalogue/queries";
import { BrandMark } from "@/components/ui/BrandMark";
import { buttonClassName } from "@/components/ui/Button";
import { PluginMark } from "@/components/ui/PluginMark";
import { selectFeaturedPlugins } from "../../featured-plugins";
import { QuickStart } from "../QuickStart";
import styles from "./HomeHero.module.css";

/** Props for the home hero section. */
export interface HomeHeroProps {
  readonly plugins: readonly CataloguePlugin[];
  readonly stats: CatalogueStats | null;
}

const PILLAR_VALUE_BY_SLUG: Readonly<Record<string, string>> = {
  "code-intelligence": "Language-aware symbols, diagnostics and safe edits.",
  "experience-intelligence": "Accessible, responsive design guidance for every interface.",
  "vcs-intelligence": "Deterministic Git, review and platform workflows.",
};

function shortPluginName(name: string): string {
  return name.replace(/^AIO\s+/i, "").trim();
}

function pillarValue(plugin: CataloguePlugin): string {
  return (
    PILLAR_VALUE_BY_SLUG[plugin.slug] ?? "Specialist capabilities composed through one MCP runtime."
  );
}

function pillarMeta(plugin: CataloguePlugin): string {
  if (plugin.capabilities.length > 0) {
    return `${plugin.capabilities.length} capabilities`;
  }
  if (plugin.skills.length > 0) {
    return `${plugin.skills.length} skills`;
  }
  return "Knowledge package";
}

/** Landing hero with primary calls to action and a pillar-based ecosystem map. */
export function HomeHero({ plugins, stats }: HomeHeroProps) {
  const pillars = selectFeaturedPlugins(plugins, 3);
  const statLine = stats
    ? `${stats.pluginCount} plugins · ${stats.capabilityCount} capabilities · ${stats.skillCount} skills`
    : "Loading generated catalogue";

  return (
    <section className={styles.hero} aria-labelledby="home-hero-heading">
      <div className={`container ${styles.heroGrid}`}>
        <div className={styles.copy}>
          <h1 id="home-hero-heading" className={styles.title}>
            Intelligence for <span className={styles.titleAccent}>every layer</span> of the work.
          </h1>
          <p className={styles.lede}>
            AIO MCP gives models real, deterministic tools and specialist knowledge through one open
            plugin runtime. Understand code, design better interfaces and ship changes with
            confidence — all governed by explicit permissions.
          </p>

          <div className={styles.actions}>
            <Link className={buttonClassName("primary", "lg")} to="/plugins">
              Explore plugins
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link className={buttonClassName("secondary", "lg")} to="/docs/overview">
              <BookOpen size={18} aria-hidden="true" />
              Read the docs
            </Link>
          </div>

          <QuickStart />

          <p className={styles.note}>
            <span>{statLine}</span>
            <span className={styles.noteDot} aria-hidden="true" />
            <span>Generated automatically from the aio-mcp organisation</span>
          </p>
        </div>

        <div className={styles.visual}>
          <span className={styles.orbit} aria-hidden="true" />
          <span className={styles.orbitInner} aria-hidden="true" />
          <div className={styles.panel} aria-label="AIO MCP ecosystem map">
            <div className={styles.panelHeader}>
              <div className={styles.brandGroup}>
                <BrandMark className={styles.brandMark} />
                <div className={styles.brandText}>
                  <span className={styles.brandName}>AIO MCP</span>
                  <span className={styles.brandSub}>One runtime, specialist plugins</span>
                </div>
              </div>
              <span className={styles.pill}>
                {stats ? `${stats.pluginCount} plugins` : "Live catalogue"}
              </span>
            </div>

            <div className={styles.foundation}>
              <span className={styles.foundationLabel}>Shared foundation</span>
              <span className={styles.foundationChip}>MCP over stdio</span>
              <span className={styles.foundationChip}>Deterministic capabilities</span>
              <span className={styles.foundationChip}>Explicit permissions</span>
            </div>

            <div className={styles.pillars}>
              {pillars.length > 0
                ? pillars.map((plugin) => (
                    <div key={plugin.id} className={styles.pillar}>
                      <PluginMark plugin={plugin} size="md" />
                      <span className={styles.pillarText}>
                        <span className={styles.pillarName}>{shortPluginName(plugin.name)}</span>
                        <span className={styles.pillarValue}>{pillarValue(plugin)}</span>
                      </span>
                      <span className={styles.pillarMeta}>{pillarMeta(plugin)}</span>
                    </div>
                  ))
                : [0, 1, 2].map((index) => (
                    <span key={index} className={styles.skeletonRow} aria-hidden="true" />
                  ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
