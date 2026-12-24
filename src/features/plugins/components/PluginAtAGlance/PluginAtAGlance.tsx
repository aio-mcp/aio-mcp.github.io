import { FileText } from "lucide-react";
import type { CataloguePlugin } from "@/domain/catalogue/contract";
import { formatDate } from "@/lib/format";
import { PluginPanel } from "../PluginPanel";
import styles from "./PluginAtAGlance.module.css";

/** Sticky metadata card with package, repository and documentation facts. */
export function PluginAtAGlance({ plugin }: { readonly plugin: CataloguePlugin }) {
  const { repository } = plugin;

  return (
    <PluginPanel
      as="aside"
      title="At a glance"
      headingId="plugin-glance-heading"
      icon={<FileText size={18} />}
    >
      <dl className={styles.glanceList}>
        <div className={styles.glanceRow}>
          <dt className={styles.glanceLabel}>Version</dt>
          <dd className={styles.glanceValue}>v{plugin.version}</dd>
        </div>
        <div className={styles.glanceRow}>
          <dt className={styles.glanceLabel}>Plugin ID</dt>
          <dd className={styles.glanceValue}>
            <code>{plugin.id}</code>
          </dd>
        </div>
        <div className={styles.glanceRow}>
          <dt className={styles.glanceLabel}>Publisher</dt>
          <dd className={styles.glanceValue}>{plugin.publisher}</dd>
        </div>
        <div className={styles.glanceRow}>
          <dt className={styles.glanceLabel}>SDK version</dt>
          <dd className={styles.glanceValue}>{plugin.sdkVersion}</dd>
        </div>
        <div className={styles.glanceRow}>
          <dt className={styles.glanceLabel}>Last updated</dt>
          <dd className={styles.glanceValue}>{formatDate(plugin.lastUpdated)}</dd>
        </div>
        <div className={styles.glanceRow}>
          <dt className={styles.glanceLabel}>Repository</dt>
          <dd className={styles.glanceValue}>
            <a
              className={styles.glanceLink}
              href={repository.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {repository.fullName}
            </a>
          </dd>
        </div>
        {plugin.docsUrl && (
          <div className={styles.glanceRow}>
            <dt className={styles.glanceLabel}>Docs</dt>
            <dd className={styles.glanceValue}>
              <a
                className={styles.glanceLink}
                href={plugin.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open documentation
              </a>
            </dd>
          </div>
        )}
        <div className={styles.glanceRow}>
          <dt className={styles.glanceLabel}>Manifest</dt>
          <dd className={styles.glanceValue}>
            <code>{repository.manifestPath}</code>
          </dd>
        </div>
        <div className={styles.glanceRow}>
          <dt className={styles.glanceLabel}>Commit</dt>
          <dd className={styles.glanceValue}>
            <code>{repository.commitSha.slice(0, 10)}</code>
          </dd>
        </div>
        <div className={styles.glanceRow}>
          <dt className={styles.glanceLabel}>Entry assembly</dt>
          <dd className={styles.glanceValue}>
            <code>{plugin.entryAssembly}</code>
          </dd>
        </div>
        {repository.license && (
          <div className={styles.glanceRow}>
            <dt className={styles.glanceLabel}>License</dt>
            <dd className={styles.glanceValue}>{repository.license}</dd>
          </div>
        )}
      </dl>
    </PluginPanel>
  );
}
