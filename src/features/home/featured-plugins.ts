import type { CataloguePlugin } from "@/domain/catalogue/contract";
import { compareText } from "@/domain/catalogue/contract";

const FEATURED_PRIORITY = [
  "code-intelligence",
  "experience-intelligence",
  "vcs-intelligence",
] as const;

/**
 * Picks a small, stable set of pillar plugins for the home page.
 * Falls back to the most capable plugins when a pillar is absent.
 */
export function selectFeaturedPlugins(
  plugins: readonly CataloguePlugin[],
  limit = 3,
): CataloguePlugin[] {
  const selected: CataloguePlugin[] = [];
  const seen = new Set<string>();

  for (const slug of FEATURED_PRIORITY) {
    const plugin = plugins.find((entry) => entry.slug === slug);
    if (plugin && !seen.has(plugin.id)) {
      selected.push(plugin);
      seen.add(plugin.id);
    }
  }

  const remaining = plugins
    .filter((plugin) => !seen.has(plugin.id))
    .sort(
      (left, right) =>
        right.capabilities.length - left.capabilities.length ||
        right.skills.length - left.skills.length ||
        compareText(left.name.toLowerCase(), right.name.toLowerCase()),
    );

  for (const plugin of remaining) {
    if (selected.length >= limit) break;
    selected.push(plugin);
    seen.add(plugin.id);
  }

  return selected.slice(0, limit);
}
