import { CopyButton } from "../CopyButton";
import styles from "./CodeBlock.module.css";

/** Props for a terminal-style code block with optional copy action. */
export interface CodeBlockProps {
  readonly code: string;
  readonly label?: string;
  readonly copyLabel?: string;
  readonly copyable?: boolean;
  readonly className?: string;
}

/**
 * Dark code surface used for install commands and documentation snippets.
 * The `pre` is focusable so keyboard users can horizontally scroll long code.
 */
export function CodeBlock({
  code,
  label = "shell",
  copyLabel = "Copy",
  copyable = true,
  className,
}: CodeBlockProps) {
  return (
    <div className={`${styles.codeBlock} ${className ?? ""}`.trim()}>
      {copyable && (
        <div className={styles.header}>
          <span className={styles.label}>{label}</span>
          <CopyButton text={code} label={copyLabel} copiedLabel="Copied" variant="onDark" />
        </div>
      )}
      <pre className={styles.pre} tabIndex={0}>
        <code>{code}</code>
      </pre>
    </div>
  );
}
