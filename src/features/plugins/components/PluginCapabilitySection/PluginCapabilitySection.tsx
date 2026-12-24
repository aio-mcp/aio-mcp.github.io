import { Braces } from "lucide-react";
import type { CataloguePlugin } from "@/domain/catalogue/contract";
import { PluginPanel } from "../PluginPanel";
import styles from "./PluginCapabilitySection.module.css";

interface ContributionGroup {
  readonly label: string;
  readonly values: readonly string[];
}

function getAdditionalContributions(plugin: CataloguePlugin): ContributionGroup[] {
  const groups: ContributionGroup[] = [
    { label: "Tools", values: plugin.tools },
    { label: "Context providers", values: plugin.contextProviders },
    { label: "File types", values: plugin.fileTypes },
    { label: "File handlers", values: plugin.fileHandlers },
    { label: "Enrichers", values: plugin.enrichers },
    { label: "Resources", values: plugin.resources },
  ];
  return groups.filter((group) => group.values.length > 0);
}

/** Executable capabilities plus any additional manifest contribution arrays. */
export function PluginCapabilitySection({ plugin }: { readonly plugin: CataloguePlugin }) {
  const additionalGroups = getAdditionalContributions(plugin);

  return (
    <PluginPanel
      title="Capabilities"
      headingId="plugin-capabilities-heading"
      icon={<Braces size={18} />}
      badge={`${plugin.capabilities.length} declared`}
      lead="Deterministic operations this plugin contributes to the AIO-MCP runtime. Models discover them progressively by task category and invoke them with structured arguments."
    >
      {plugin.capabilities.length > 0 ? (
        <ul className={styles.codeGrid} aria-label="Capability identifiers">
          {plugin.capabilities.map((capability) => (
            <li key={capability} className={styles.codeItem}>
              {capability}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.emptyNote}>
          This plugin does not contribute executable capabilities. Its value comes from the skills
          and knowledge it makes available to the model.
        </p>
      )}

      {additionalGroups.length > 0 && (
        <div className={styles.subSection}>
          <h3 className={styles.subTitle}>Additional contributions</h3>
          <ul className={styles.contributionList}>
            {additionalGroups.map((group) => (
              <li key={group.label} className={styles.contributionRow}>
                <span className={styles.contributionLabel}>{group.label}</span>
                <span className={styles.contributionValues}>
                  {group.values.map((value) => (
                    <span key={value} className={styles.microChip}>
                      {value}
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </PluginPanel>
  );
}
