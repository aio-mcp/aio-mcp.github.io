import { Search } from "lucide-react";
import {
  PLUGIN_SORT_OPTIONS,
  type CategoryGroupFacet,
  type PluginSort,
} from "@/domain/catalogue/queries";
import styles from "./PluginFilters.module.css";

/** Props for the catalogue search, sort and hierarchical category toolbar. */
export interface PluginFiltersProps {
  readonly query: string;
  readonly sort: PluginSort;
  readonly selectedBase: string | null;
  readonly selectedCategories: readonly string[];
  readonly categoryGroups: readonly CategoryGroupFacet[];
  readonly resultCount: number;
  readonly totalCount: number;
  readonly hasActiveFilters: boolean;
  readonly onQueryChange: (query: string) => void;
  readonly onSortChange: (sort: PluginSort) => void;
  readonly onSelectBase: (baseId: string | null) => void;
  readonly onToggleCategory: (category: string) => void;
  readonly onClearChildCategories: () => void;
  readonly onClearCategories: () => void;
  readonly onReset: () => void;
}

/**
 * Labelled, keyboard-friendly toolbar for searching, sorting and filtering
 * plugins by base category and optional framework/specialty children.
 */
export function PluginFilters({
  query,
  sort,
  selectedBase,
  selectedCategories,
  categoryGroups,
  resultCount,
  totalCount,
  hasActiveFilters,
  onQueryChange,
  onSortChange,
  onSelectBase,
  onToggleCategory,
  onClearChildCategories,
  onClearCategories,
  onReset,
}: PluginFiltersProps) {
  const allCategoriesSelected = selectedBase === null && selectedCategories.length === 0;
  const activeGroup = selectedBase
    ? (categoryGroups.find((group) => group.id === selectedBase) ?? null)
    : null;
  const hasChildSelection = selectedCategories.length > 0;
  const categorySummary = activeGroup
    ? ` · ${activeGroup.label}${hasChildSelection ? ` (${selectedCategories.length} selected)` : ""}`
    : "";

  return (
    <div className={styles.toolbar} role="search" aria-label="Filter plugin catalogue">
      <div className={styles.topRow}>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor="plugin-search">
            Search plugins
          </label>
          <div className={styles.searchWrap}>
            <Search className={styles.searchIcon} size={18} aria-hidden="true" />
            <input
              id="plugin-search"
              className={styles.searchInput}
              type="search"
              value={query}
              placeholder="Search by name, description or tag…"
              autoComplete="off"
              onChange={(event) => onQueryChange(event.target.value)}
            />
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor="plugin-sort">
            Sort by
          </label>
          <select
            id="plugin-sort"
            className={styles.select}
            value={sort}
            onChange={(event) => {
              const nextSort = event.target.value as PluginSort;
              onSortChange(nextSort);
            }}
          >
            {PLUGIN_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.categorySection} role="group" aria-labelledby="category-filter-label">
        <div className={styles.categoryHeader}>
          <span id="category-filter-label" className={styles.legend}>
            Categories
          </span>
          {!allCategoriesSelected && (
            <button type="button" className={styles.clearLink} onClick={onClearCategories}>
              Clear category filter
            </button>
          )}
        </div>
        <div className={styles.chips}>
          <button
            type="button"
            className={`${styles.chip} ${allCategoriesSelected ? styles.chipActive : ""}`.trim()}
            aria-pressed={allCategoriesSelected}
            onClick={onClearCategories}
          >
            All <span className={styles.chipCount}>{totalCount}</span>
          </button>
          {categoryGroups.map((group) => {
            const active = selectedBase === group.id;
            return (
              <button
                key={group.id}
                type="button"
                className={`${styles.chip} ${active ? styles.chipActive : ""}`.trim()}
                aria-pressed={active}
                title={`Filter by ${group.label}`}
                onClick={() => onSelectBase(active ? null : group.id)}
              >
                {group.label} <span className={styles.chipCount}>{group.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeGroup && activeGroup.children.length > 0 && (
        <div className={styles.subPanel} role="group" aria-labelledby="subcategory-filter-label">
          <div className={styles.categoryHeader}>
            <span id="subcategory-filter-label" className={styles.legend}>
              {activeGroup.id === "engineering"
                ? `${activeGroup.label} specialties & frameworks`
                : `${activeGroup.label} specialties`}
            </span>
            {hasChildSelection && (
              <button type="button" className={styles.clearLink} onClick={onClearChildCategories}>
                Clear {activeGroup.label.toLowerCase()} filters
              </button>
            )}
          </div>
          <div className={styles.subChips}>
            <button
              type="button"
              className={`${styles.subChip} ${!hasChildSelection ? styles.subChipActive : ""}`.trim()}
              aria-pressed={!hasChildSelection}
              onClick={onClearChildCategories}
            >
              All {activeGroup.label} <span className={styles.chipCount}>{activeGroup.count}</span>
            </button>
            {activeGroup.children.map((child) => {
              const active = selectedCategories.includes(child.id);
              return (
                <button
                  key={child.id}
                  type="button"
                  className={`${styles.subChip} ${active ? styles.subChipActive : ""}`.trim()}
                  aria-pressed={active}
                  title={child.id}
                  onClick={() => onToggleCategory(child.id)}
                >
                  {child.label} <span className={styles.chipCount}>{child.count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className={styles.resultBar}>
        <p className={styles.resultCount} role="status" aria-live="polite">
          Showing <strong>{resultCount}</strong> of <strong>{totalCount}</strong> plugins
          {categorySummary}
        </p>
        {hasActiveFilters && (
          <button type="button" className={styles.resetButton} onClick={onReset}>
            Reset search, filters and sort
          </button>
        )}
      </div>
    </div>
  );
}
