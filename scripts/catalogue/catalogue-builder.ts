/**
 * Orchestrates one complete catalogue generation run.
 *
 * The builder discovers organisation repositories, inspects each repository
 * tree for `*.plugin.json` manifests, fetches only required files, isolates
 * per-repository failures, validates the candidate catalogue and emits a
 * structured report. It performs no publishing itself; `publish-output.ts`
 * handles atomic replacement after this function reports a publishable run.
 */

import path from "node:path";
import {
  CATALOGUE_SCHEMA_VERSION,
  compareText,
  type CataloguePlugin,
  type PluginCatalogue,
} from "../../src/domain/catalogue/contract";
import { validateCatalogue } from "../../src/domain/catalogue/catalogue-validator";
import { derivePluginSlug } from "../../src/domain/catalogue/slug";
import type { GeneratorConfig } from "./config";
import { mapManifestToPlugin, sortPlugins, type MappedReadme } from "./plugin-mapper";
import { parsePluginManifest } from "./manifest-parser";
import { extractReadmeMetadata, type ReadmeMetadata } from "./readme-extractor";
import { findLogoPath, findManifestPaths, findReadmePath, isTrackedLogoUrl } from "./tree";
import type {
  CatalogueReport,
  CatalogueReportSummary,
  ExclusionReport,
  GitHubRepositorySummary,
  GitHubTree,
  ManifestReport,
  RepositoryReport,
  RepositorySource,
  RetrievalFailureReport,
} from "./types";

/** Options for one catalogue build. */
export interface BuildCatalogueOptions {
  readonly config: GeneratorConfig;
  readonly source: RepositorySource;
  /** Clock override used by tests to make timestamps deterministic. */
  readonly now?: () => Date;
}

/** Result of a catalogue build, including non-publishable candidates for diagnostics. */
export interface BuildCatalogueResult {
  readonly catalogue: PluginCatalogue;
  readonly report: CatalogueReport;
  readonly publishable: boolean;
}

interface InvalidManifestRecord {
  readonly repository: string;
  readonly path: string;
  readonly errors: readonly string[];
}

function describeError(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

function rawFileUrl(
  rawBaseUrl: string,
  owner: string,
  repository: string,
  ref: string,
  filePath: string,
): string {
  const encodedPath = filePath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${rawBaseUrl.replace(/\/+$/, "")}/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}/${encodeURIComponent(ref)}/${encodedPath}`;
}

function dedupeAndSortRepositories(
  repositories: readonly GitHubRepositorySummary[],
): GitHubRepositorySummary[] {
  const unique = new Map<string, GitHubRepositorySummary>();
  for (const repository of repositories) {
    unique.set(repository.fullName.toLowerCase(), repository);
  }

  return [...unique.values()].sort(
    (left, right) =>
      compareText(left.name.toLowerCase(), right.name.toLowerCase()) ||
      compareText(left.fullName, right.fullName),
  );
}

function createCandidateCatalogue(
  organization: string,
  repositoryCount: number,
  plugins: readonly CataloguePlugin[],
  excludedRepositories: readonly string[],
  generatedAt: string,
): PluginCatalogue {
  return {
    schemaVersion: CATALOGUE_SCHEMA_VERSION,
    generatedAt,
    source: {
      organization,
      repositoryCount,
      pluginCount: plugins.length,
      excludedRepositories: [...excludedRepositories].sort(compareText),
    },
    plugins,
  };
}

function createSummary(input: {
  readonly discovered: number;
  readonly processed: number;
  readonly repositories: readonly RepositoryReport[];
  readonly exclusions: readonly ExclusionReport[];
  readonly invalidManifests: readonly InvalidManifestRecord[];
  readonly plugins: readonly CataloguePlugin[];
  readonly warnings: readonly string[];
  readonly errors: readonly string[];
}): CatalogueReportSummary {
  return {
    repositoriesDiscovered: input.discovered,
    repositoriesProcessed: input.processed,
    repositoriesWithPlugins: input.repositories.filter((repository) =>
      repository.manifests.some((manifest) => manifest.status === "valid"),
    ).length,
    repositoriesExcluded: input.exclusions.length,
    repositoriesWithInvalidManifests: input.repositories.filter(
      (repository) => repository.status === "invalid-manifest",
    ).length,
    repositoriesUnavailable: input.repositories.filter(
      (repository) => repository.status === "unavailable",
    ).length,
    validPlugins: input.plugins.length,
    invalidManifests: input.invalidManifests.length,
    warnings: input.warnings.length,
    errors: input.errors.length,
  };
}

function relativeOutputPath(config: GeneratorConfig): string {
  return path.relative(config.projectRoot, config.cataloguePath).split(path.sep).join("/");
}

/**
 * Runs a complete catalogue generation pass.
 *
 * Retrieval or validation errors are collected across all repositories; the
 * returned report still describes every repository processed. Publication is
 * allowed only when `publishable` is true.
 */
export async function buildCatalogue(
  options: BuildCatalogueOptions,
): Promise<BuildCatalogueResult> {
  const { config, source } = options;
  const now = options.now ?? (() => new Date());
  const startedAt = now().toISOString();

  const errors: string[] = [];
  const warnings: string[] = [];
  const repositories: RepositoryReport[] = [];
  const exclusions: ExclusionReport[] = [];
  const invalidManifests: InvalidManifestRecord[] = [];
  const retrievalFailures: RetrievalFailureReport[] = [];
  const plugins: CataloguePlugin[] = [];

  let discoveredRepositories: GitHubRepositorySummary[] = [];
  try {
    discoveredRepositories = dedupeAndSortRepositories(
      await source.listOrganizationRepositories(config.organization),
    );
  } catch (error) {
    errors.push(
      `Unable to list repositories for organisation ${config.organization}: ${describeError(error)}`,
    );
  }

  const seenIds = new Map<string, string>();
  const seenSlugs = new Map<string, string>();
  let processedRepositories = 0;

  for (const repository of discoveredRepositories) {
    if (config.excludedRepositories.has(repository.name.toLowerCase())) {
      exclusions.push({
        repository: repository.fullName,
        reason: "excluded-by-configuration",
        detail:
          "Repository is excluded from plugin discovery by configuration (the AIO-MCP core repository is excluded by default).",
      });
      continue;
    }

    processedRepositories += 1;
    const owner = repository.ownerLogin;
    const repositoryName = repository.name;
    const repositoryFullName = `${owner}/${repositoryName}`;

    const baseRepositoryReport = {
      name: repositoryName,
      fullName: repositoryFullName,
      url: repository.htmlUrl,
      defaultBranch: repository.defaultBranch,
    } as const;

    let commitSha: string;
    let treeSha: string;
    try {
      const commit = await source.getCommit(owner, repositoryName, repository.defaultBranch);
      commitSha = commit.sha;
      treeSha = commit.treeSha;
    } catch (error) {
      const detail = describeError(error);
      const message = `${repositoryFullName}: unable to retrieve commit metadata: ${detail}`;
      errors.push(message);
      retrievalFailures.push({ repository: repositoryFullName, path: null, error: detail });
      repositories.push({
        ...baseRepositoryReport,
        status: "unavailable",
        commitSha: null,
        manifests: [],
        warnings: [],
        errors: [message],
      });
      continue;
    }

    let tree: GitHubTree;
    try {
      tree = await source.getTree(owner, repositoryName, treeSha);
    } catch (error) {
      const detail = describeError(error);
      const message = `${repositoryFullName}: unable to retrieve repository tree: ${detail}`;
      errors.push(message);
      retrievalFailures.push({ repository: repositoryFullName, path: null, error: detail });
      repositories.push({
        ...baseRepositoryReport,
        status: "unavailable",
        commitSha,
        manifests: [],
        warnings: [],
        errors: [message],
      });
      continue;
    }

    if (tree.truncated) {
      const message = `${repositoryFullName}: repository tree remained truncated; manifest discovery cannot be guaranteed complete`;
      errors.push(message);
      retrievalFailures.push({
        repository: repositoryFullName,
        path: null,
        error: "Repository tree remained truncated after expansion.",
      });
      repositories.push({
        ...baseRepositoryReport,
        status: "unavailable",
        commitSha,
        manifests: [],
        warnings: [],
        errors: [message],
      });
      continue;
    }

    const manifestPaths = findManifestPaths(tree.entries);
    if (manifestPaths.length === 0) {
      const detail = "No *.plugin.json manifest was found in the repository tree.";
      exclusions.push({
        repository: repositoryFullName,
        reason: "no-plugin-manifest",
        detail,
      });
      repositories.push({
        ...baseRepositoryReport,
        status: "excluded",
        commitSha,
        manifests: [],
        warnings: [],
        errors: [],
      });
      continue;
    }

    const repoErrors: string[] = [];
    const repoWarnings: string[] = [];
    const manifestReports: ManifestReport[] = [];
    let repoUnavailable = false;
    let repoInvalid = false;

    const readmePath = findReadmePath(tree.entries);
    let readmeText: string | null = null;
    if (readmePath === null) {
      const warning = `${repositoryFullName}: no README file found; using manifest metadata only`;
      warnings.push(warning);
      repoWarnings.push(warning);
    } else {
      try {
        readmeText = await source.getRawFile(owner, repositoryName, commitSha, readmePath);
        if (readmeText === null) {
          const warning = `${repositoryFullName}: README ${readmePath} was not found at ${commitSha}; using manifest metadata only`;
          warnings.push(warning);
          repoWarnings.push(warning);
        }
      } catch (error) {
        const warning = `${repositoryFullName}: README retrieval failed for ${readmePath}: ${describeError(error)}`;
        warnings.push(warning);
        repoWarnings.push(warning);
      }
    }

    let readmeMetadata: ReadmeMetadata | null = null;
    if (readmeText !== null && readmePath !== null) {
      try {
        readmeMetadata = extractReadmeMetadata(readmeText, {
          owner,
          repository: repositoryName,
          ref: commitSha,
          readmePath,
          rawBaseUrl: config.rawBaseUrl,
        });
      } catch (error) {
        const warning = `${repositoryFullName}: README metadata extraction failed for ${readmePath}: ${describeError(error)}`;
        warnings.push(warning);
        repoWarnings.push(warning);
      }
    }

    if (
      readmeMetadata?.logoUrl &&
      !isTrackedLogoUrl(
        readmeMetadata.logoUrl,
        {
          rawBaseUrl: config.rawBaseUrl,
          owner,
          repository: repositoryName,
          ref: commitSha,
        },
        tree.entries,
      )
    ) {
      const warning = `${repositoryFullName}: README logo reference is not present in the repository snapshot; using monogram fallback`;
      warnings.push(warning);
      repoWarnings.push(warning);
      readmeMetadata = { ...readmeMetadata, logoUrl: null };
    }

    const readmeUrl =
      readmePath !== null
        ? rawFileUrl(config.rawBaseUrl, owner, repositoryName, commitSha, readmePath)
        : null;

    for (const manifestPath of manifestPaths) {
      let rawManifest: string | null;
      try {
        rawManifest = await source.getRawFile(owner, repositoryName, commitSha, manifestPath);
      } catch (error) {
        const detail = describeError(error);
        const message = `${repositoryFullName}: unable to retrieve manifest ${manifestPath}: ${detail}`;
        errors.push(message);
        repoErrors.push(message);
        retrievalFailures.push({
          repository: repositoryFullName,
          path: manifestPath,
          error: detail,
        });
        manifestReports.push({
          path: manifestPath,
          pluginId: null,
          status: "unavailable",
          errors: [message],
          warnings: [],
        });
        repoUnavailable = true;
        continue;
      }

      if (rawManifest === null) {
        const detail = `Manifest ${manifestPath} was listed in the repository tree but returned 404 at commit ${commitSha}.`;
        const message = `${repositoryFullName}: ${detail}`;
        errors.push(message);
        repoErrors.push(message);
        retrievalFailures.push({
          repository: repositoryFullName,
          path: manifestPath,
          error: detail,
        });
        manifestReports.push({
          path: manifestPath,
          pluginId: null,
          status: "unavailable",
          errors: [message],
          warnings: [],
        });
        repoUnavailable = true;
        continue;
      }

      const parsed = parsePluginManifest(rawManifest);
      const parserWarnings = parsed.warnings.map((warning) => `${manifestPath}: ${warning}`);
      for (const warning of parserWarnings) {
        warnings.push(`${repositoryFullName}: ${warning}`);
      }

      if (parsed.manifest === null) {
        const manifestErrors = parsed.errors.map((error) => `${manifestPath}: ${error}`);
        const globalErrors = manifestErrors.map((error) => `${repositoryFullName}: ${error}`);
        errors.push(...globalErrors);
        repoErrors.push(...globalErrors);
        invalidManifests.push({
          repository: repositoryFullName,
          path: manifestPath,
          errors: manifestErrors,
        });
        manifestReports.push({
          path: manifestPath,
          pluginId: null,
          status: "invalid",
          errors: manifestErrors,
          warnings: parserWarnings,
        });
        repoInvalid = true;
        continue;
      }

      const manifest = parsed.manifest;
      const slug = derivePluginSlug(manifest.id);
      const duplicateProblems: string[] = [];
      const existingId = seenIds.get(manifest.id);
      if (existingId) {
        duplicateProblems.push(`plugin id "${manifest.id}" is already declared by ${existingId}`);
      }
      const existingSlug = seenSlugs.get(slug);
      if (existingSlug) {
        duplicateProblems.push(`plugin slug "${slug}" is already declared by ${existingSlug}`);
      }

      if (duplicateProblems.length > 0) {
        const manifestErrors = duplicateProblems.map((problem) => `${manifestPath}: ${problem}`);
        const globalErrors = manifestErrors.map((error) => `${repositoryFullName}: ${error}`);
        errors.push(...globalErrors);
        repoErrors.push(...globalErrors);
        invalidManifests.push({
          repository: repositoryFullName,
          path: manifestPath,
          errors: manifestErrors,
        });
        manifestReports.push({
          path: manifestPath,
          pluginId: manifest.id,
          status: "invalid",
          errors: manifestErrors,
          warnings: parserWarnings,
        });
        repoInvalid = true;
        continue;
      }

      let mappedReadme: MappedReadme | null = null;
      if (readmeMetadata && readmeUrl) {
        mappedReadme = { url: readmeUrl, metadata: readmeMetadata };
      }

      let fallbackLogoUrl: string | null = null;
      if (!mappedReadme?.metadata.logoUrl) {
        const logoPath = findLogoPath(tree.entries);
        if (logoPath) {
          fallbackLogoUrl = rawFileUrl(
            config.rawBaseUrl,
            owner,
            repositoryName,
            commitSha,
            logoPath,
          );
        }
      }

      try {
        const plugin = mapManifestToPlugin({
          manifest,
          repository,
          commit: { sha: commitSha, treeSha, committedAt: null },
          manifestPath,
          readme: mappedReadme,
          fallbackLogoUrl,
        });
        const declaredBy = `${repositoryFullName}#${manifestPath}`;
        seenIds.set(manifest.id, declaredBy);
        seenSlugs.set(slug, declaredBy);
        plugins.push(plugin);
        manifestReports.push({
          path: manifestPath,
          pluginId: manifest.id,
          status: "valid",
          errors: [],
          warnings: parserWarnings,
        });
      } catch (error) {
        const manifestErrors = [
          `${manifestPath}: failed to map manifest into the catalogue: ${describeError(error)}`,
        ];
        const globalErrors = manifestErrors.map(
          (errorMessage) => `${repositoryFullName}: ${errorMessage}`,
        );
        errors.push(...globalErrors);
        repoErrors.push(...globalErrors);
        invalidManifests.push({
          repository: repositoryFullName,
          path: manifestPath,
          errors: manifestErrors,
        });
        manifestReports.push({
          path: manifestPath,
          pluginId: manifest.id,
          status: "invalid",
          errors: manifestErrors,
          warnings: parserWarnings,
        });
        repoInvalid = true;
      }
    }

    const status: RepositoryReport["status"] = repoUnavailable
      ? "unavailable"
      : repoInvalid
        ? "invalid-manifest"
        : "plugins";

    repositories.push({
      ...baseRepositoryReport,
      status,
      commitSha,
      manifests: manifestReports,
      warnings: repoWarnings,
      errors: repoErrors,
    });
  }

  const sortedPlugins = sortPlugins(plugins);
  const generatedAt = now().toISOString();
  const excludedRepositoryNames = exclusions.map((exclusion) => exclusion.repository);
  const candidateCatalogue = createCandidateCatalogue(
    config.organization,
    discoveredRepositories.length,
    sortedPlugins,
    excludedRepositoryNames,
    generatedAt,
  );

  if (sortedPlugins.length === 0) {
    errors.push("No valid plugins were found; refusing to publish an empty catalogue.");
  }

  const validationIssues = validateCatalogue(candidateCatalogue, { requireSorted: true }).filter(
    (issue) =>
      !(
        sortedPlugins.length === 0 &&
        issue.startsWith("catalogue.plugins: at least one plugin is required")
      ),
  );
  for (const issue of validationIssues) {
    errors.push(`Catalogue validation failed: ${issue}`);
  }

  const publishable = errors.length === 0;
  const finishedAt = now().toISOString();
  const summary = createSummary({
    discovered: discoveredRepositories.length,
    processed: processedRepositories,
    repositories,
    exclusions,
    invalidManifests,
    plugins: sortedPlugins,
    warnings,
    errors,
  });

  const report: CatalogueReport = {
    schemaVersion: 1,
    organization: config.organization,
    generatedAt,
    startedAt,
    finishedAt,
    status: publishable ? "success" : "failed",
    published: publishable,
    outputPath: relativeOutputPath(config),
    summary,
    repositories,
    exclusions,
    invalidManifests,
    retrievalFailures,
    errors,
    warnings,
  };

  return { catalogue: candidateCatalogue, report, publishable };
}
