import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { DocsNavItem } from "../../docs-navigation";
import styles from "./DocsPager.module.css";

/** Props for previous/next documentation navigation. */
export interface DocsPagerProps {
  readonly previous: DocsNavItem | null;
  readonly next: DocsNavItem | null;
}

/** Sequential reading links at the bottom of every documentation page. */
export function DocsPager({ previous, next }: DocsPagerProps) {
  if (!previous && !next) return null;

  return (
    <nav className={styles.pager} aria-label="Documentation pages">
      {previous ? (
        <Link className={styles.card} to={`/docs/${previous.id}`}>
          <span className={styles.direction}>
            <ArrowLeft size={13} aria-hidden="true" />
            Previous
          </span>
          <span className={styles.title}>{previous.title}</span>
        </Link>
      ) : (
        <span aria-hidden="true" />
      )}
      {next ? (
        <Link className={`${styles.card} ${styles.next}`.trim()} to={`/docs/${next.id}`}>
          <span className={styles.direction}>
            Next
            <ArrowRight size={13} aria-hidden="true" />
          </span>
          <span className={styles.title}>{next.title}</span>
        </Link>
      ) : (
        <span aria-hidden="true" />
      )}
    </nav>
  );
}
