import { useEffect, useId, useRef, type RefObject } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, ShieldCheck, Terminal, TriangleAlert, X } from "lucide-react";
import { Link } from "react-router-dom";
import type { CataloguePlugin } from "@/domain/catalogue/contract";
import { describePermission } from "@/domain/catalogue/permissions";
import { Button } from "@/components/ui/Button";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { PluginMark } from "@/components/ui/PluginMark";
import styles from "./InstallModal.module.css";

const FOCUSABLE_SELECTOR = [
  "a[href]:not([tabindex='-1'])",
  "button:not([disabled]):not([tabindex='-1'])",
  "input:not([disabled]):not([tabindex='-1'])",
  "select:not([disabled]):not([tabindex='-1'])",
  "textarea:not([disabled]):not([tabindex='-1'])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

function useDialogFocus(dialogRef: RefObject<HTMLDivElement | null>, onClose: () => void): void {
  useEffect(() => {
    const dialog = dialogRef.current;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    document.body.classList.add("modal-open");
    dialog?.focus();

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialog) return;

      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;

      if (event.shiftKey) {
        if (document.activeElement === first || document.activeElement === dialog) {
          event.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.classList.remove("modal-open");
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, [dialogRef, onClose]);
}

/** Props for the install instructions dialog. */
export interface InstallModalProps {
  readonly plugin: CataloguePlugin;
  readonly onClose: () => void;
}

/**
 * Accessible modal dialog showing the generated install command, copy action,
 * permissions and trust guidance. Handles Escape, focus trap and focus return.
 */
export function InstallModal({ plugin, onClose }: InstallModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  useDialogFocus(dialogRef, onClose);

  const { installation } = plugin;
  const shortSha = installation.ref.slice(0, 10);

  const dialog = (
    <div className={styles.overlay}>
      <button
        type="button"
        className={styles.backdrop}
        aria-label="Close install dialog"
        tabIndex={-1}
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
      >
        <div className={styles.header}>
          <div className={styles.headingGroup}>
            <PluginMark plugin={plugin} size="md" />
            <div>
              <span className={styles.eyebrow}>Install plugin</span>
              <h2 id={titleId} className={styles.title}>
                {plugin.name}
              </h2>
            </div>
          </div>
          <button
            type="button"
            className={styles.closeButton}
            aria-label="Close install dialog"
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className={styles.body}>
          <p id={descriptionId} className={styles.intro}>
            Run this command in a terminal with the AIO-MCP CLI installed. The command pins commit{" "}
            <code>{shortSha}</code> from <code>{plugin.repository.fullName}</code> for a
            reproducible install.
          </p>

          <section className={styles.terminalHelp} aria-labelledby={`${titleId}-terminal-help`}>
            <h3 id={`${titleId}-terminal-help`} className={styles.helpTitle}>
              <Terminal size={16} aria-hidden="true" />
              New to the terminal?
            </h3>
            <p className={styles.helpText}>
              A terminal is the text-based window where you type commands — called{" "}
              <strong>Terminal</strong> on macOS, <strong>PowerShell</strong> on Windows, or
              available inside code editors such as VS Code and Cursor. Copy the command below,
              paste it into the terminal and press Enter. If <code>aio-mcp</code> is not installed
              yet, follow the{" "}
              <Link className={styles.inlineLink} to="/docs/install" onClick={onClose}>
                installation guide
              </Link>{" "}
              first.
            </p>
          </section>

          <CodeBlock code={installation.command} label="terminal" copyLabel="Copy command" />

          <ul className={styles.notes}>
            {installation.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>

          <section className={styles.panel} aria-label="Permissions requested">
            <h3 className={styles.panelHeading}>
              <ShieldCheck size={17} aria-hidden="true" />
              {plugin.permissions.length > 0
                ? `Permissions requested (${plugin.permissions.length})`
                : "No permissions declared"}
            </h3>
            {plugin.permissions.length > 0 ? (
              <ul className={styles.permissionList}>
                {plugin.permissions.map((permission) => {
                  const described = describePermission(permission);
                  return (
                    <li key={permission}>
                      <span className={styles.permissionName}>{permission}</span>
                      <span className={styles.permissionDetail}>
                        {described.label} — {described.description}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className={styles.panelText}>
                This plugin declares no host permissions in its manifest. It still contributes
                knowledge and skills that are loaded by the AIO-MCP runtime.
              </p>
            )}
          </section>

          <section className={`${styles.panel} ${styles.warningPanel}`} aria-label="Trust warning">
            <h3 className={styles.panelHeading}>
              <TriangleAlert size={17} aria-hidden="true" />
              Review before you trust
            </h3>
            <p className={styles.warningText}>
              Only install and trust plugins you have reviewed. Plugins run in-process with the host
              and can exercise every permission granted to them.
              {installation.trustsSkills
                ? " The --trust flag marks this plugin and its skills as trusted; without it, skill instructions carry an untrusted-content warning."
                : ""}
            </p>
          </section>

          <div className={styles.links}>
            <Link className={styles.link} to="/docs/install" onClick={onClose}>
              Installation guide
            </Link>
            <a
              className={styles.link}
              href={plugin.repository.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Review source on GitHub
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>

          <div className={styles.footer}>
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(dialog, document.body);
}
