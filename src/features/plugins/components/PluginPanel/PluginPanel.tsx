import type { ReactNode } from "react";
import styles from "./PluginPanel.module.css";

/** Props for the shared plugin detail panel shell. */
export interface PluginPanelProps {
  readonly title: string;
  readonly headingId: string;
  readonly icon: ReactNode;
  readonly badge?: ReactNode;
  readonly lead?: string;
  readonly as?: "section" | "aside";
  readonly id?: string;
  readonly children: ReactNode;
}

/**
 * Consistent panel shell used by every plugin detail section and sidebar card.
 * Keeps headings, icon tiles and badge placement aligned across sections.
 */
export function PluginPanel({
  title,
  headingId,
  icon,
  badge,
  lead,
  as = "section",
  id,
  children,
}: PluginPanelProps) {
  const Element = as;
  return (
    <Element className={styles.panel} aria-labelledby={headingId} id={id}>
      <div className={styles.panelHeader}>
        <h2 id={headingId} className={styles.panelTitle}>
          <span className={styles.titleIcon} aria-hidden="true">
            {icon}
          </span>
          {title}
        </h2>
        {badge !== undefined && <span className={styles.countBadge}>{badge}</span>}
      </div>
      {lead && <p className={styles.lead}>{lead}</p>}
      {children}
    </Element>
  );
}
