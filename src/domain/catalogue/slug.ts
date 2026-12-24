/**
 * Deterministic plugin identifier → route slug conversion.
 *
 * Official AIO-MCP plugin identifiers use the `aio.` namespace. Stripping that
 * single prefix produces readable routes such as `code-intelligence` and
 * `vcs-intelligence.github` while keeping the derivation fully automatic.
 */

const NAMESPACE_PREFIX = "aio.";

/**
 * Derives a URL-safe slug from a plugin identifier.
 *
 * @param pluginId Plugin identifier from `aio.plugin.json`.
 * @returns Lower-case slug used by `/plugins/:slug` and static route folders.
 */
export function derivePluginSlug(pluginId: string): string {
  const normalized = pluginId.trim().toLowerCase();
  const withoutNamespace = normalized.startsWith(NAMESPACE_PREFIX)
    ? normalized.slice(NAMESPACE_PREFIX.length)
    : normalized;

  return withoutNamespace
    .replace(/[^a-z0-9.-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "");
}

/**
 * Returns the canonical client-side route for a plugin slug.
 *
 * @param slug Plugin slug from the generated catalogue.
 */
export function pluginRoutePath(slug: string): string {
  return `/plugins/${slug}`;
}
