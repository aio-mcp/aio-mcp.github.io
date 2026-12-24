import { ArrowUpRight, BookOpen } from "lucide-react";
import type { CataloguePlugin } from "@/domain/catalogue/contract";
import { PluginPanel } from "../PluginPanel";
import styles from "./PluginOverviewSection.module.css";

/** Overview panel built from the generated README summary or manifest fallback. */
export function PluginOverviewSection({ plugin }: { readonly plugin: CataloguePlugin }) {
  return (
    <PluginPanel title="Overview" headingId="plugin-overview-heading" icon={<BookOpen size={18} />}>
      <p className={styles.paragraph}>{plugin.readme?.excerpt ?? plugin.description}</p>

      <details className={styles.manifestDetails}>
        <summary className={styles.manifestSummary}>
          Technical description from the plugin manifest
        </summary>
        <p className={styles.manifestText}>{plugin.description}</p>
      </details>

      <div className={styles.readmeNote}>
        {plugin.readme ? (
          <>
            <span>Summary extracted from the plugin README.</span>
            <a
              className={styles.inlineLink}
              href={plugin.readme.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Read the full README
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          </>
        ) : (
          <span>
            No README summary was available; the description above comes from the manifest.
          </span>
        )}
        {plugin.docsUrl && (
          <a
            className={styles.inlineLink}
            href={plugin.docsUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Plugin documentation
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        )}
      </div>
    </PluginPanel>
  );
}
