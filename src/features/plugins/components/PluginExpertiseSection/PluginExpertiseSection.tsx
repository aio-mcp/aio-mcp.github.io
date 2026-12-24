import { Sparkles } from "lucide-react";
import type { CataloguePlugin } from "@/domain/catalogue/contract";
import { PluginPanel } from "../PluginPanel";
import styles from "./PluginExpertiseSection.module.css";

/** Available expertise panel listing every skill contributed by the plugin. */
export function PluginExpertiseSection({ plugin }: { readonly plugin: CataloguePlugin }) {
  return (
    <PluginPanel
      title="Available expertise"
      headingId="plugin-expertise-heading"
      icon={<Sparkles size={18} />}
      badge={`${plugin.skills.length} skill${plugin.skills.length === 1 ? "" : "s"}`}
      lead="Skills are focused instructions the model can load on demand when a task matches. They keep the base context compact while making specialist knowledge available when it matters."
    >
      {plugin.skills.length > 0 ? (
        <ul className={styles.chipCloud} aria-label="Skill identifiers">
          {plugin.skills.map((skill) => (
            <li key={skill} className={styles.chip}>
              {skill}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.emptyNote}>This plugin does not contribute any skills.</p>
      )}
    </PluginPanel>
  );
}
