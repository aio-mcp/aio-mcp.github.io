import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { CopyButton } from "@/components/ui/CopyButton";
import styles from "./QuickStart.module.css";

const INSTALL_COMMAND = "dotnet tool install --global AIO.Core";

/**
 * Homepage getting-started card: install command, copy action and a direct
 * link to the full installation guide. Placed directly under the hero CTAs.
 */
export function QuickStart() {
  return (
    <aside className={styles.quickStart} aria-labelledby="home-quickstart-heading">
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>Getting started</span>
          <h2 id="home-quickstart-heading" className={styles.title}>
            Install once, then add plugins.
          </h2>
        </div>
        <Link className={styles.guideLink} to="/docs/install">
          Install guide
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      <div className={styles.terminal}>
        <span className={styles.dots} aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span className={styles.commandLine}>
          <span className={styles.prompt} aria-hidden="true">
            $
          </span>
          <code className={styles.command}>{INSTALL_COMMAND}</code>
        </span>
        <CopyButton
          text={INSTALL_COMMAND}
          label="Copy command"
          copiedLabel="Copied"
          variant="onDark"
          size="sm"
        />
      </div>

      <p className={styles.hint}>
        Requires .NET 10. Verify with <code>aio-mcp --version</code>, then add plugins from the
        catalogue.
      </p>
    </aside>
  );
}
