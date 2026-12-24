import { Search } from "lucide-react";
import type { CataloguePlugin } from "@/domain/catalogue/contract";
import { Button } from "@/components/ui/Button";
import { PluginCard } from "@/features/plugins/components/PluginCard";
import { PluginFilters } from "@/features/plugins/components/PluginFilters";
import { usePluginFilters } from "@/features/plugins/hooks/usePluginFilters";
import styles from "./PluginCatalogueView.module.css";

/** Searchable, filterable and sortable plugin grid driven by generated JSON. */
export function PluginCatalogueView({ plugins }: { readonly plugins: readonly CataloguePlugin[] }) {
  const filters = usePluginFilters(plugins);

  return (
    <div className={styles.view}>
      <PluginFilters
        query={filters.query}
        sort={filters.sort}
        selectedBase={filters.baseCategory}
        selectedCategories={filters.categories}
        categoryGroups={filters.categoryGroups}
        resultCount={filters.filteredPlugins.length}
        totalCount={plugins.length}
        hasActiveFilters={filters.hasActiveFilters}
        onQueryChange={filters.setQuery}
        onSortChange={filters.setSort}
        onSelectBase={filters.selectBaseCategory}
        onToggleCategory={filters.toggleCategory}
        onClearChildCategories={filters.clearCategoryChildren}
        onClearCategories={filters.clearCategories}
        onReset={filters.resetFilters}
      />

      {filters.filteredPlugins.length > 0 ? (
        <div className={styles.grid}>
          {filters.filteredPlugins.map((plugin) => (
            <PluginCard key={plugin.id} plugin={plugin} />
          ))}
        </div>
      ) : (
        <div className={styles.empty} role="status">
          <span className={styles.emptyIcon} aria-hidden="true">
            <Search size={24} />
          </span>
          <h2 className={styles.emptyTitle}>No plugins match those filters</h2>
          <p className={styles.emptyText}>
            Try a broader search term, or clear the category filter to see the complete catalogue.
          </p>
          <Button variant="secondary" onClick={filters.resetFilters}>
            Reset filters
          </Button>
        </div>
      )}
    </div>
  );
}
