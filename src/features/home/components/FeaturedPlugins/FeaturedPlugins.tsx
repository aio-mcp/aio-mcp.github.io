import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { CataloguePlugin } from "@/domain/catalogue/contract";
import { PluginCard } from "@/features/plugins/components/PluginCard";
import { selectFeaturedPlugins } from "../../featured-plugins";
import styles from "./FeaturedPlugins.module.css";

/** Home page showcase of pillar plugins, selected from the generated catalogue. */
export function FeaturedPlugins({ plugins }: { readonly plugins: readonly CataloguePlugin[] }) {
  const featured = selectFeaturedPlugins(plugins, 3);
  if (featured.length === 0) return null;

  return (
    <section className={styles.section} aria-labelledby="home-featured-heading">
      <div className="container">
        <div className={styles.header}>
          <div>
            <span className={styles.eyebrow}>The specialist plugins</span>
            <h2 id="home-featured-heading" className={styles.title}>
              Three pillars. One <span className={styles.titleAccent}>ecosystem.</span>
            </h2>
            <p className={styles.lede}>
              Start with Code Intelligence, Experience Intelligence and VCS Intelligence — then add
              language modules and platform extensions as your work needs them. Every entry is
              generated live from its plugin manifest, with exact capabilities, skills and install
              steps.
            </p>
          </div>
          <Link className={styles.allLink} to="/plugins">
            Browse all {plugins.length} plugins
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className={styles.grid}>
          {featured.map((plugin) => (
            <PluginCard key={plugin.id} plugin={plugin} />
          ))}
        </div>
      </div>
    </section>
  );
}
