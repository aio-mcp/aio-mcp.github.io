import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { compareText, type CataloguePlugin } from "@/domain/catalogue/contract";
import {
  DEFAULT_PLUGIN_SORT,
  filterPlugins,
  getCategoryBaseId,
  getCategoryGroups,
  isCategoryBaseId,
  isPluginSort,
  type CategoryGroupFacet,
  type PluginSort,
} from "@/domain/catalogue/queries";

/** Filter controller returned by {@link usePluginFilters}. */
export interface PluginFiltersController {
  readonly query: string;
  readonly baseCategory: string | null;
  readonly categories: readonly string[];
  readonly sort: PluginSort;
  readonly filteredPlugins: readonly CataloguePlugin[];
  readonly categoryGroups: readonly CategoryGroupFacet[];
  readonly activeGroup: CategoryGroupFacet | null;
  readonly hasActiveFilters: boolean;
  readonly setQuery: (query: string) => void;
  readonly setSort: (sort: PluginSort) => void;
  readonly selectBaseCategory: (baseId: string | null) => void;
  readonly toggleCategory: (category: string) => void;
  readonly clearCategoryChildren: () => void;
  readonly clearCategories: () => void;
  readonly resetFilters: () => void;
}

function canonicalCategories(searchParams: URLSearchParams): string[] {
  const unique = new Set(
    searchParams
      .getAll("category")
      .map((category) => category.trim())
      .filter((category) => category.length > 0),
  );
  return [...unique].sort(compareText);
}

/**
 * Synchronises catalogue search, hierarchical category filters (base category
 * plus framework/specialty children), and sort order with URL search params.
 */
export function usePluginFilters(plugins: readonly CataloguePlugin[]): PluginFiltersController {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const sortParam = searchParams.get("sort");
  const sort = isPluginSort(sortParam) ? sortParam : DEFAULT_PLUGIN_SORT;
  const categories = useMemo(() => canonicalCategories(searchParams), [searchParams]);
  const rawBase = searchParams.get("base");

  // A child category deep link without a base still opens its parent group.
  const firstCategory = categories[0];
  const baseCategory: string | null = isCategoryBaseId(rawBase)
    ? rawBase
    : firstCategory
      ? getCategoryBaseId(firstCategory)
      : null;

  const updateParams = useCallback(
    (mutate: (params: URLSearchParams) => void): void => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          mutate(next);
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const setQuery = useCallback(
    (nextQuery: string): void => {
      updateParams((params) => {
        if (nextQuery.length > 0) params.set("q", nextQuery);
        else params.delete("q");
      });
    },
    [updateParams],
  );

  const setSort = useCallback(
    (nextSort: PluginSort): void => {
      updateParams((params) => {
        if (nextSort === DEFAULT_PLUGIN_SORT) params.delete("sort");
        else params.set("sort", nextSort);
      });
    },
    [updateParams],
  );

  const selectBaseCategory = useCallback(
    (baseId: string | null): void => {
      updateParams((params) => {
        params.delete("category");
        if (baseId) params.set("base", baseId);
        else params.delete("base");
      });
    },
    [updateParams],
  );

  const toggleCategory = useCallback(
    (category: string): void => {
      const categoryBase = getCategoryBaseId(category);
      updateParams((params) => {
        const selected = new Set(params.getAll("category"));
        if (selected.has(category)) selected.delete(category);
        else selected.add(category);
        params.delete("category");
        [...selected].sort(compareText).forEach((value) => params.append("category", value));
        params.set("base", categoryBase);
      });
    },
    [updateParams],
  );

  const clearCategoryChildren = useCallback((): void => {
    updateParams((params) => params.delete("category"));
  }, [updateParams]);

  const clearCategories = useCallback((): void => {
    updateParams((params) => {
      params.delete("category");
      params.delete("base");
    });
  }, [updateParams]);

  const resetFilters = useCallback((): void => {
    updateParams((params) => {
      params.delete("q");
      params.delete("category");
      params.delete("base");
      params.delete("sort");
    });
  }, [updateParams]);

  const filteredPlugins = useMemo(
    () =>
      filterPlugins(plugins, {
        query,
        baseCategory,
        categories,
        sort,
      }),
    [plugins, query, baseCategory, categories, sort],
  );

  const categoryGroups = useMemo(() => getCategoryGroups(plugins), [plugins]);
  const activeGroup = baseCategory
    ? (categoryGroups.find((group) => group.id === baseCategory) ?? null)
    : null;
  const hasActiveFilters =
    query.trim().length > 0 ||
    baseCategory !== null ||
    categories.length > 0 ||
    sort !== DEFAULT_PLUGIN_SORT;

  return {
    query,
    baseCategory,
    categories,
    sort,
    filteredPlugins,
    categoryGroups,
    activeGroup,
    hasActiveFilters,
    setQuery,
    setSort,
    selectBaseCategory,
    toggleCategory,
    clearCategoryChildren,
    clearCategories,
    resetFilters,
  };
}
