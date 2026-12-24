import type {
  CatalogueDependency,
  CataloguePlugin,
  PluginCatalogue,
} from "../../src/domain/catalogue/contract";
import { derivePluginSlug } from "../../src/domain/catalogue/slug";

/** 40-character commit SHA used by test fixtures. */
export const FIXTURE_SHA = "1234567890abcdef1234567890abcdef12345678";

/** Options for building a self-consistent plugin fixture. */
export interface FixturePluginOptions {
  readonly slug: string;
  readonly name: string;
  readonly description: string;
  readonly version?: string;
  readonly lastUpdated?: string;
  readonly categories?: readonly string[];
  readonly tags?: readonly string[];
  readonly capabilities?: readonly string[];
  readonly skills?: readonly string[];
  readonly permissions?: readonly string[];
  readonly dependencies?: readonly CatalogueDependency[];
  readonly docsUrl?: string | null;
  readonly iconUrl?: string | null;
  readonly repositoryName?: string;
}

/**
 * Builds a valid catalogue plugin whose install command always matches the
 * shared validator's invariants.
 */
export function createFixturePlugin(options: FixturePluginOptions): CataloguePlugin {
  const id = `aio.${options.slug}`;
  const slug = derivePluginSlug(id);
  const repositoryName = options.repositoryName ?? slug;
  const permissions = options.permissions ?? [];
  const skills = options.skills ?? [];
  const flags: string[] = [];
  if (permissions.length > 0) flags.push("--grant");
  if (skills.length > 0) flags.push("--trust");
  const flagsSuffix = flags.length > 0 ? ` ${flags.join(" ")}` : "";
  const installBase = `github:aio-mcp/${repositoryName}@${FIXTURE_SHA}`;
  const notes = ["Review the plugin manifest and source repository before installing."];
  if (permissions.length > 0)
    notes.push("--grant grants every permission declared in the manifest.");
  if (skills.length > 0) notes.push("--trust marks the plugin and its skills as trusted.");

  return {
    id,
    slug,
    name: options.name,
    description: options.description,
    version: options.version ?? "1.0.0",
    publisher: "aio-plugins",
    sdkVersion: "1.0.0",
    entryAssembly: `${repositoryName}.dll`,
    entryType: `AioMcp.Plugins.${repositoryName}.Plugin`,
    lastUpdated: options.lastUpdated ?? "2026-01-15T10:00:00.000Z",
    docsUrl: options.docsUrl ?? null,
    iconUrl: options.iconUrl ?? null,
    readme: {
      url: `https://raw.githubusercontent.com/aio-mcp/${repositoryName}/${FIXTURE_SHA}/README.md`,
      excerpt: `${options.name} README summary for tests.`,
    },
    repository: {
      owner: "aio-mcp",
      name: repositoryName,
      fullName: `aio-mcp/${repositoryName}`,
      url: `https://github.com/aio-mcp/${repositoryName}`,
      defaultBranch: "main",
      manifestPath: "aio.plugin.json",
      subdirectory: null,
      commitSha: FIXTURE_SHA,
      updatedAt: options.lastUpdated ?? "2026-01-15T10:00:00.000Z",
      archived: false,
      license: null,
      homepage: null,
    },
    installation: {
      command: `aio-mcp install ${installBase}${flagsSuffix}`,
      source: `github:aio-mcp/${repositoryName}`,
      owner: "aio-mcp",
      repository: repositoryName,
      ref: FIXTURE_SHA,
      refName: "main",
      manifestPath: "aio.plugin.json",
      subdirectory: null,
      flags,
      grantsPermissions: permissions.length > 0,
      trustsSkills: skills.length > 0,
      notes,
    },
    categories: options.categories ?? ["software.test-engineering"],
    tags: options.tags ?? ["testing"],
    skills,
    capabilities: options.capabilities ?? [],
    tools: [],
    fileTypes: [],
    fileHandlers: [],
    enrichers: [],
    contextProviders: [],
    resources: [],
    dependencies: options.dependencies ?? [],
    permissions,
  };
}

/** Creates a valid catalogue document from plugins. */
export function createFixtureCatalogue(
  plugins: readonly CataloguePlugin[],
  generatedAt = "2026-01-20T12:00:00.000Z",
): PluginCatalogue {
  const repositories = new Set(plugins.map((plugin) => plugin.repository.fullName));
  return {
    schemaVersion: 1,
    generatedAt,
    source: {
      organization: "aio-mcp",
      repositoryCount: repositories.size,
      pluginCount: plugins.length,
      excludedRepositories: ["aio-mcp/core"],
    },
    plugins,
  };
}

/** Standard alpha and beta plugins used by frontend and generator tests. */
export const ALPHA_PLUGIN = createFixturePlugin({
  slug: "alpha",
  name: "AIO Alpha",
  description: "Alpha plugin for code analysis, deterministic tools and repository workflows.",
  categories: ["software.alpha-engineering", "software.version-control"],
  tags: ["alpha", "code", "analysis"],
  capabilities: ["alpha.project.inspect", "alpha.diagnostics", "alpha.review"],
  skills: ["alpha-engineering", "alpha-testing"],
  permissions: ["FileSystemRead", "ProcessExecution"],
  dependencies: [{ id: "aio.beta", version: ">=1.0.0", optional: false }],
  docsUrl: "https://aio-mcp.github.io/alpha/",
  lastUpdated: "2026-01-10T09:00:00.000Z",
});

export const BETA_PLUGIN = createFixturePlugin({
  slug: "beta",
  name: "AIO Beta",
  description: "Beta plugin providing design knowledge, accessibility guidance and visual systems.",
  categories: ["design", "design.web"],
  tags: ["design", "accessibility"],
  capabilities: [],
  skills: [
    "beta-foundations",
    "beta-accessibility",
    "beta-responsive-design",
    "beta-content-design",
  ],
  permissions: [],
  docsUrl: null,
  lastUpdated: "2026-01-18T15:30:00.000Z",
});

export const TEST_CATALOGUE = createFixtureCatalogue([ALPHA_PLUGIN, BETA_PLUGIN]);
