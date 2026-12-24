import { Blocks, Compass, Cpu, ShieldCheck } from "lucide-react";
import styles from "./FeatureGrid.module.css";

const FEATURES = [
  {
    title: "Progressive discovery",
    text: "Models see compact task categories and capability summaries first, then request detailed schemas only when a step genuinely needs them.",
    icon: Compass,
  },
  {
    title: "Deterministic execution",
    text: "Parsing, diffing, diagnostics and analysis run in specialised engines. The model chooses and composes; the runtime does the precise work.",
    icon: Cpu,
  },
  {
    title: "Composable by design",
    text: "Plugins extend each other through explicit dependencies, shared project context, capability composition and provenance-tagged enrichment.",
    icon: Blocks,
  },
  {
    title: "Permissioned by default",
    text: "Capabilities declare the access they need. Policy decides what is granted, and installation only trusts plugins you have reviewed.",
    icon: ShieldCheck,
  },
] as const;

/** Static platform principles section, grounded in the AIO-MCP core runtime. */
export function FeatureGrid() {
  return (
    <section className={styles.section} aria-labelledby="home-platform-heading">
      <div className="container">
        <div className={styles.header}>
          <div>
            <span className={styles.eyebrow}>Why AIO-MCP</span>
            <h2 id="home-platform-heading" className={styles.title}>
              A protocol layer with <span className={styles.titleAccent}>working parts.</span>
            </h2>
          </div>
          <p className={styles.lede}>
            AIO-MCP runs as an MCP server over stdio, discovers capabilities contributed by plugins
            and returns structured results that other plugins can enrich. It gives models a stable
            contract without asking them to improvise the tooling.
          </p>
        </div>

        <div className={styles.grid}>
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <article key={feature.title} className={styles.card}>
                <div className={styles.cardTop}>
                  <span className={styles.iconTile} aria-hidden="true">
                    <Icon size={20} />
                  </span>
                  <span className={styles.index}>{String(index + 1).padStart(2, "0")}</span>
                </div>
                <h3 className={styles.cardTitle}>{feature.title}</h3>
                <p className={styles.cardText}>{feature.text}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
