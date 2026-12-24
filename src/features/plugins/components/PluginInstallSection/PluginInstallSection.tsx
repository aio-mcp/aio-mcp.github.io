import { ShieldCheck, Terminal } from "lucide-react";
import { Link } from "react-router-dom";
import type { CataloguePlugin } from "@/domain/catalogue/contract";
import { Button } from "@/components/ui/Button";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { PluginPanel } from "../PluginPanel";
import styles from "./PluginInstallSection.module.css";

/** Props for the installation panel. */
export interface PluginInstallSectionProps {
  readonly plugin: CataloguePlugin;
  readonly onOpenInstallDialog: () => void;
}

/** Installation command, installer notes and dialog trigger. */
export function PluginInstallSection({ plugin, onOpenInstallDialog }: PluginInstallSectionProps) {
  return (
    <PluginPanel
      title="Installation"
      headingId="plugin-install-heading"
      icon={<Terminal size={18} />}
      badge="pinned to commit"
      lead="Install with the AIO-MCP CLI. The generated command pins the source commit for reproducible results and selects the correct plugin directory when a repository contains several plugins."
      id="installation"
    >
      <CodeBlock
        code={plugin.installation.command}
        label="install command"
        copyLabel="Copy command"
      />

      <ul className={styles.installNotes}>
        {plugin.installation.notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>

      <div className={styles.installActions}>
        <Button variant="secondary" onClick={onOpenInstallDialog} aria-haspopup="dialog">
          <ShieldCheck size={17} aria-hidden="true" />
          Permissions &amp; trust details
        </Button>
        <Link className={styles.inlineLink} to="/docs/install">
          Installation guide
        </Link>
      </div>
    </PluginPanel>
  );
}
