import type { CatalogueStats } from "@/domain/catalogue/queries";
import { formatCount } from "@/lib/format";
import styles from "./HomeStats.module.css";

/** Live statistics strip derived entirely from the generated catalogue. */
export function HomeStats({ stats }: { readonly stats: CatalogueStats }) {
  const items = [
    {
      value: stats.pluginCount,
      label: "Plugins",
      detail: "Installable packages discovered in the organisation",
    },
    {
      value: stats.capabilityCount,
      label: "Capabilities",
      detail: "Deterministic operations exposed to models",
    },
    {
      value: stats.skillCount,
      label: "Skills",
      detail: "Focused guidance loaded only when relevant",
    },
    {
      value: stats.repositoryCount,
      label: "Source repositories",
      detail: "Multi-plugin repositories supported automatically",
    },
  ];

  return (
    <section className={styles.stats} aria-label="Catalogue at a glance">
      <div className={`container ${styles.grid}`}>
        {items.map((item) => (
          <div key={item.label} className={styles.item}>
            <span className={styles.value}>{formatCount(item.value)}</span>
            <span className={styles.label}>{item.label}</span>
            <span className={styles.detail}>{item.detail}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
