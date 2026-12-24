import type { DocsTocEntry } from "../../markdown-headings";
import styles from "./DocsToc.module.css";

/** On-page table of contents for level-2 and level-3 headings. */
export function DocsToc({ entries }: { readonly entries: readonly DocsTocEntry[] }) {
  if (entries.length === 0) return null;

  return (
    <aside className={styles.toc} aria-label="On this page">
      <p className={styles.title}>On this page</p>
      <ul className={styles.list}>
        {entries.map((entry) => (
          <li key={entry.id} className={entry.level === 3 ? styles.nested : undefined}>
            <a className={styles.link} href={`#${entry.id}`}>
              {entry.title}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
