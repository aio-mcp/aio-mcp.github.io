/**
 * Shared data contract for the generated AIO-MCP plugin catalogue.
 *
 * The generator (`scripts/catalogue/`) produces this structure and the React
 * application consumes it. Keeping the contract in one dependency-free module
 * prevents the frontend from learning GitHub or manifest-parsing concerns.
 */

/** Version of the catalogue document shape. Bump when the contract changes incompatibly. */
export const CATALOGUE_SCHEMA_VERSION = 1 as const;

/** Public URL path of the generated catalogue, relative to the deployment root. */
export const CATALOGUE_PUBLIC_PATH = "data/plugins.json" as const;

/** Prefix used by every generated plugin detail route. */
export const PLUGIN_ROUTE_PREFIX = "/plugins/" as const;

/** Lower-case dotted/dashed plugin identifier, for example `aio.code-intelligence.typescript`. */
export const PLUGIN_ID_PATTERN = /^[a-z0-9]+(?:[.-][a-z0-9]+)+$/;

/** URL-safe route slug, for example `code-intelligence.typescript`. */
export const PLUGIN_SLUG_PATTERN = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;

/** Semantic version accepted for plugin manifests (pre-release and build suffixes allowed). */
export const SEMVER_PATTERN =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

/** Code-unit string comparison used wherever deterministic ordering is required. */
export function compareText(left: string, right: string): number {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

/** A dependency declared by a plugin manifest. */
export interface CatalogueDependency {
  /** Plugin identifier that must (or optionally may) be installed. */
  readonly id: string;
  /** Version constraint declared by the manifest, for example `>=1.3.1`. */
  readonly version: string;
  /** Whether the dependency is optional. */
  readonly optional: boolean;
}

/** Source repository metadata captured at the generated commit snapshot. */
export interface CatalogueRepository {
  readonly owner: string;
  readonly name: string;
  readonly fullName: string;
  readonly url: string;
  readonly defaultBranch: string;
  /** Repository-relative POSIX path of the manifest, for example `aio.plugin.json`. */
  readonly manifestPath: string;
  /** Subdirectory passed to the AIO-MCP installer, or `null` for root manifests. */
  readonly subdirectory: string | null;
  readonly commitSha: string;
  readonly updatedAt: string;
  readonly archived: boolean;
  readonly license: string | null;
  readonly homepage: string | null;
}

/** Supplementary README information. It never overrides authoritative manifest fields. */
export interface CatalogueReadme {
  readonly url: string;
  /** Short plain-text summary extracted from the README. */
  readonly excerpt: string;
}

/** Installation details derived from repository metadata and AIO-MCP conventions. */
export interface CatalogueInstallation {
  /** Complete command suitable for copying into a terminal. */
  readonly command: string;
  /** GitHub source reference without flags, for example `github:aio-mcp/vcs-intelligence`. */
  readonly source: string;
  readonly owner: string;
  readonly repository: string;
  /** Immutable commit SHA used as the install ref. */
  readonly ref: string;
  /** Default branch name recorded for humans; not used in the command. */
  readonly refName: string;
  readonly manifestPath: string;
  readonly subdirectory: string | null;
  /** Installer flags in command order. */
  readonly flags: readonly string[];
  readonly grantsPermissions: boolean;
  readonly trustsSkills: boolean;
  readonly notes: readonly string[];
}

/** One plugin entry in the generated catalogue. */
export interface CataloguePlugin {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly description: string;
  readonly version: string;
  readonly publisher: string;
  readonly sdkVersion: string;
  readonly entryAssembly: string;
  readonly entryType: string;
  readonly lastUpdated: string;
  readonly docsUrl: string | null;
  readonly iconUrl: string | null;
  readonly readme: CatalogueReadme | null;
  readonly repository: CatalogueRepository;
  readonly installation: CatalogueInstallation;
  readonly categories: readonly string[];
  readonly tags: readonly string[];
  readonly skills: readonly string[];
  readonly capabilities: readonly string[];
  readonly tools: readonly string[];
  readonly fileTypes: readonly string[];
  readonly fileHandlers: readonly string[];
  readonly enrichers: readonly string[];
  readonly contextProviders: readonly string[];
  readonly resources: readonly string[];
  readonly dependencies: readonly CatalogueDependency[];
  readonly permissions: readonly string[];
}

/** Top-level metadata about the generated catalogue. */
export interface CatalogueSource {
  readonly organization: string;
  readonly repositoryCount: number;
  readonly pluginCount: number;
  readonly excludedRepositories: readonly string[];
}

/** Complete generated plugin catalogue. */
export interface PluginCatalogue {
  readonly schemaVersion: typeof CATALOGUE_SCHEMA_VERSION;
  readonly generatedAt: string;
  readonly source: CatalogueSource;
  readonly plugins: readonly CataloguePlugin[];
}
