/**
 * Pure catalogue queries used by the React application.
 *
 * Keeping search, filtering, sorting and aggregate calculations pure makes
 * them deterministic, cheap and straightforward to test without React.
 */

import { compareText, type CataloguePlugin, type PluginCatalogue } from "./contract";

/** Supported catalogue sort orders. */
export type PluginSort = "name" | "updated" | "capabilities" | "skills";

/** Sort choices rendered by the catalogue toolbar. */
export const PLUGIN_SORT_OPTIONS: readonly {
  readonly value: PluginSort;
  readonly label: string;
}[] = [
  { value: "name", label: "Name A–Z" },
  { value: "updated", label: "Recently updated" },
  { value: "capabilities", label: "Most capabilities" },
  { value: "skills", label: "Most skills" },
];

/** Default ordering for the catalogue. */
export const DEFAULT_PLUGIN_SORT: PluginSort = "name";

/** Catalog filter state, suitable for synchronising with URL search params. */
export interface PluginFilterState {
  readonly query: string;
  /** Optional base category group (`design`, `engineering`, etc.). */
  readonly baseCategory?: string | null;
  /** Exact category child filters (for example one framework). */
  readonly categories: readonly string[];
  readonly sort: PluginSort;
}

/** A category option with its plugin count. */
export interface CategoryFacet {
  readonly id: string;
  readonly label: string;
  readonly count: number;
}

/** Base category groups used by the catalogue filter. */
export type CategoryBaseId =
  "design" | "engineering" | "version-control" | "code-intelligence" | "other";

/** Exact subcategory option inside a base category group. */
export interface CategoryChildFacet {
  readonly id: string;
  readonly label: string;
  readonly count: number;
}

/** A base category with its nested framework/specialty filters. */
export interface CategoryGroupFacet {
  readonly id: CategoryBaseId;
  readonly label: string;
  readonly count: number;
  readonly children: readonly CategoryChildFacet[];
}

/** Aggregate counts displayed on the home page and catalogue header. */
export interface CatalogueStats {
  readonly pluginCount: number;
  readonly repositoryCount: number;
  readonly capabilityCount: number;
  readonly skillCount: number;
  readonly categoryCount: number;
  readonly toolCount: number;
}

const WORD_LABELS: Readonly<Record<string, string>> = {
  ai: "AI",
  api: "API",
  cd: "CD",
  ci: "CI",
  codeintelligence: "Code Intelligence",
  csharp: "C#",
  css: "CSS",
  github: "GitHub",
  gitlab: "GitLab",
  html: "HTML",
  javascript: "JavaScript",
  mcp: "MCP",
  nextjs: "Next.js",
  python: "Python",
  rust: "Rust",
  typescript: "TypeScript",
  ui: "UI",
  ux: "UX",
  vcs: "VCS",
};

const BASE_CATEGORY_ORDER: readonly CategoryBaseId[] = [
  "design",
  "engineering",
  "version-control",
  "code-intelligence",
  "other",
];

const BASE_CATEGORY_LABELS: Readonly<Record<CategoryBaseId, string>> = {
  design: "Design",
  engineering: "Engineering",
  "version-control": "Version Control",
  "code-intelligence": "Code Intelligence",
  other: "Other",
};

const ROOT_CATEGORY_BY_BASE: Readonly<Partial<Record<CategoryBaseId, string>>> = {
  design: "design",
  "version-control": "software.version-control",
  "code-intelligence": "codeintelligence",
};

/**
 * Converts a category id such as `software.typescript-engineering` into a
 * human-friendly label (dropping the leading `software` grouping word).
 */
export function formatCategoryLabel(category: string): string {
  const tokens = category
    .split(".")
    .flatMap((segment) => segment.split("-"))
    .map((token) => token.trim().toLowerCase())
    .filter((token) => token.length > 0);

  const visibleTokens = tokens[0] === "software" && tokens.length > 1 ? tokens.slice(1) : tokens;

  return visibleTokens
    .map((token) => {
      const label = WORD_LABELS[token];
      if (label) return label;
      return token.charAt(0).toUpperCase() + token.slice(1);
    })
    .join(" ");
}

/** Maps any manifest category id into one of the base filter groups. */
export function getCategoryBaseId(category: string): CategoryBaseId {
  const normalized = category.trim().toLowerCase();
  if (normalized === "design" || normalized.startsWith("design.")) return "design";
  if (
    normalized === "software.version-control" ||
    normalized.startsWith("software.version-control.")
  ) {
    return "version-control";
  }
  if (/^software\.[a-z0-9-]+-engineering$/.test(normalized)) return "engineering";
  if (normalized === "codeintelligence" || normalized.startsWith("codeintelligence.")) {
    return "code-intelligence";
  }
  return "other";
}

/** Human label for a base category group. */
export function getCategoryBaseLabel(baseId: CategoryBaseId): string {
  return BASE_CATEGORY_LABELS[baseId];
}

function childLabelFor(category: string, baseId: CategoryBaseId): string {
  const formatted = formatCategoryLabel(category);
  if (baseId === "engineering" && formatted.endsWith(" Engineering")) {
    return formatted.slice(0, -" Engineering".length);
  }

  const prefix = `${getCategoryBaseLabel(baseId)} `;
  if (formatted.toLowerCase().startsWith(prefix.toLowerCase())) {
    return formatted.slice(prefix.length);
  }
  return formatted;
}

/** Type guard for a base category id parsed from a URL. */
export function isCategoryBaseId(value: string | null): value is CategoryBaseId {
  return BASE_CATEGORY_ORDER.some((baseId) => baseId === value);
}

/** Type guard for a supported sort value parsed from a URL. */
export function isPluginSort(value: string | null): value is PluginSort {
  return PLUGIN_SORT_OPTIONS.some((option) => option.value === value);
}

/**
 * Returns true when a plugin matches every whitespace-separated search token.
 * Name, description, tags, categories, skills and capabilities are searched.
 */
export function pluginMatchesQuery(plugin: CataloguePlugin, query: string): boolean {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token.length > 0);

  if (tokens.length === 0) return true;

  const haystack = [
    plugin.name,
    plugin.description,
    plugin.id,
    plugin.publisher,
    ...plugin.tags,
    ...plugin.categories,
    ...plugin.skills,
    ...plugin.capabilities,
    ...plugin.tools,
  ]
    .join(" ")
    .toLowerCase();

  return tokens.every((token) => haystack.includes(token));
}

/**
 * Returns true when the plugin matches any selected exact category. When no
 * exact child is selected, a base category group matches plugins belonging to
 * any category in that group. With neither selected, every plugin matches.
 */
export function pluginMatchesCategories(
  plugin: CataloguePlugin,
  selectedCategories: readonly string[],
  baseCategory: string | null = null,
): boolean {
  if (selectedCategories.length > 0) {
    return selectedCategories.some((category) => plugin.categories.includes(category));
  }
  if (baseCategory) {
    return plugin.categories.some((category) => getCategoryBaseId(category) === baseCategory);
  }
  return true;
}

function compareNames(left: CataloguePlugin, right: CataloguePlugin): number {
  return (
    compareText(left.name.toLowerCase(), right.name.toLowerCase()) ||
    compareText(left.slug, right.slug)
  );
}

function compareUpdatedDescending(left: CataloguePlugin, right: CataloguePlugin): number {
  const leftTime = Date.parse(left.lastUpdated);
  const rightTime = Date.parse(right.lastUpdated);
  const leftValue = Number.isNaN(leftTime) ? 0 : leftTime;
  const rightValue = Number.isNaN(rightTime) ? 0 : rightTime;
  return rightValue - leftValue || compareNames(left, right);
}

function comparePlugins(left: CataloguePlugin, right: CataloguePlugin, sort: PluginSort): number {
  switch (sort) {
    case "name":
      return compareNames(left, right);
    case "updated":
      return compareUpdatedDescending(left, right);
    case "capabilities":
      return right.capabilities.length - left.capabilities.length || compareNames(left, right);
    case "skills":
      return right.skills.length - left.skills.length || compareNames(left, right);
  }
}

/**
 * Applies search, category filtering and deterministic ordering.
 * The input array is never mutated.
 */
export function filterPlugins(
  plugins: readonly CataloguePlugin[],
  filters: PluginFilterState,
): CataloguePlugin[] {
  return plugins
    .filter(
      (plugin) =>
        pluginMatchesQuery(plugin, filters.query) &&
        pluginMatchesCategories(plugin, filters.categories, filters.baseCategory ?? null),
    )
    .sort((left, right) => comparePlugins(left, right, filters.sort));
}

function countExactCategories(plugins: readonly CataloguePlugin[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const plugin of plugins) {
    for (const category of plugin.categories) {
      counts.set(category, (counts.get(category) ?? 0) + 1);
    }
  }
  return counts;
}

/** Builds alphabetically ordered exact category facets with plugin counts. */
export function getCategoryFacets(plugins: readonly CataloguePlugin[]): CategoryFacet[] {
  return [...countExactCategories(plugins).entries()]
    .map(([id, count]) => ({ id, label: formatCategoryLabel(id), count }))
    .sort((left, right) => compareText(left.label.toLowerCase(), right.label.toLowerCase()));
}

/**
 * Builds the two-level filter tree: base categories (Design, Engineering,
 * Version Control, Code Intelligence) with their framework/specialty children.
 */
export function getCategoryGroups(plugins: readonly CataloguePlugin[]): CategoryGroupFacet[] {
  const exactCounts = countExactCategories(plugins);
  const basePluginCounts = new Map<CategoryBaseId, number>();

  for (const plugin of plugins) {
    const bases = new Set(plugin.categories.map((category) => getCategoryBaseId(category)));
    bases.forEach((baseId) => {
      basePluginCounts.set(baseId, (basePluginCounts.get(baseId) ?? 0) + 1);
    });
  }

  const groups: CategoryGroupFacet[] = [];
  for (const baseId of BASE_CATEGORY_ORDER) {
    const count = basePluginCounts.get(baseId) ?? 0;
    if (count === 0) continue;

    const rootCategory = ROOT_CATEGORY_BY_BASE[baseId];
    const children: CategoryChildFacet[] = [...exactCounts.entries()]
      .filter(([category]) => getCategoryBaseId(category) === baseId && category !== rootCategory)
      .map(([category, childCount]) => ({
        id: category,
        label: childLabelFor(category, baseId),
        count: childCount,
      }))
      .sort((left, right) => compareText(left.label.toLowerCase(), right.label.toLowerCase()));

    groups.push({
      id: baseId,
      label: BASE_CATEGORY_LABELS[baseId],
      count,
      children,
    });
  }

  return groups;
}

/** Computes overview statistics directly from the generated catalogue. */
export function getCatalogueStats(catalogue: PluginCatalogue): CatalogueStats {
  const repositories = new Set<string>();
  const categories = new Set<string>();
  let capabilityCount = 0;
  let skillCount = 0;
  let toolCount = 0;

  for (const plugin of catalogue.plugins) {
    repositories.add(plugin.repository.fullName);
    plugin.categories.forEach((category) => categories.add(category));
    capabilityCount += plugin.capabilities.length;
    skillCount += plugin.skills.length;
    toolCount += plugin.tools.length;
  }

  return {
    pluginCount: catalogue.plugins.length,
    repositoryCount: repositories.size,
    capabilityCount,
    skillCount,
    categoryCount: categories.size,
    toolCount,
  };
}

/** Finds one plugin by its derived slug. */
export function findPluginBySlug(
  plugins: readonly CataloguePlugin[],
  slug: string,
): CataloguePlugin | undefined {
  return plugins.find((plugin) => plugin.slug === slug);
}
