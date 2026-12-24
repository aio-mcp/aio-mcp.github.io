import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { NavLink } from "react-router-dom";
import { DOCS_NAVIGATION } from "../../docs-navigation";
import styles from "./DocsSidebar.module.css";

/** Props for the hierarchical documentation navigation tree. */
export interface DocsSidebarProps {
  /** Called after an item is chosen (used to close the mobile drawer). */
  readonly onNavigate?: () => void;
}

function navLinkClass({ isActive }: { isActive: boolean }): string {
  const base = styles.link ?? "";
  return isActive ? `${base} ${styles.linkActive ?? ""}`.trim() : base;
}

/** Collapsible, hierarchical tree navigation for the documentation section. */
export function DocsSidebar({ onNavigate }: DocsSidebarProps) {
  const [openGroups, setOpenGroups] = useState<Readonly<Record<string, boolean>>>(() =>
    Object.fromEntries(DOCS_NAVIGATION.map((group) => [group.id, true])),
  );

  const toggleGroup = (groupId: string): void => {
    setOpenGroups((current) => ({ ...current, [groupId]: !(current[groupId] ?? true) }));
  };

  return (
    <nav className={styles.nav} aria-label="Documentation navigation">
      {DOCS_NAVIGATION.map((group) => {
        const isOpen = openGroups[group.id] ?? true;
        const listId = `docs-group-${group.id}`;
        return (
          <div key={group.id} className={styles.group}>
            <button
              type="button"
              className={styles.groupToggle}
              aria-expanded={isOpen}
              aria-controls={listId}
              onClick={() => toggleGroup(group.id)}
            >
              <span className={styles.groupTitle}>
                {group.title}
                <span className={styles.groupCount}>({group.items.length})</span>
              </span>
              <ChevronDown
                size={15}
                aria-hidden="true"
                className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ""}`.trim()}
              />
            </button>
            <ul id={listId} className={styles.list} hidden={!isOpen}>
              {group.items.map((item) => (
                <li key={item.id}>
                  <NavLink to={`/docs/${item.id}`} className={navLinkClass} onClick={onNavigate}>
                    {item.title}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
