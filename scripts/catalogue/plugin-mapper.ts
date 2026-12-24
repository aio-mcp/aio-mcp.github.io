/**
 * Maps validated remote repository metadata into one catalogue plugin entry.
 *
 * This module contains no network or filesystem I/O; it normalises arrays,
 * applies deterministic ordering and connects manifest data to installation
 * and repository metadata.
 */

import {
  compareText,
  type CataloguePlugin,
  type CatalogueReadme,
} from "../../src/domain/catalogue/contract";
import { derivePluginSlug } from "../../src/domain/catalogue/slug";
import { buildInstallation, manifestSubdirectory } from "./installation";
import type { ValidatedManifest } from "./manifest-parser";
import type { ReadmeMetadata } from "./readme-extractor";
import { sortDependencies, uniqueSortedStrings } from "./sorting";
import type { GitHubCommitSummary, GitHubRepositorySummary } from "./types";

/** README payload together with its pinned absolute URL. */
export interface MappedReadme {
  readonly url: string;
  readonly metadata: ReadmeMetadata;
}

/** All facts needed to create one plugin entry. */
export interface PluginMapperInput {
  readonly manifest: ValidatedManifest;
  readonly repository: GitHubRepositorySummary;
  readonly commit: GitHubCommitSummary;
  readonly manifestPath: string;
  readonly readme: MappedReadme | null;
  readonly fallbackLogoUrl: string | null;
}

function normaliseTopics(topics: readonly string[]): string[] {
  return uniqueSortedStrings(topics.map((topic) => topic.replace(/^#/, "").trim().toLowerCase()));
}

function normaliseHomepage(homepage: string | null): string | null {
  if (!homepage) return null;
  const trimmed = homepage.trim();
  if (trimmed.length === 0) return null;

  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * Builds a complete, deterministically ordered catalogue entry.
 */
export function mapManifestToPlugin(input: PluginMapperInput): CataloguePlugin {
  const { manifest, repository, commit, manifestPath } = input;
  const owner = repository.ownerLogin;
  const repositoryName = repository.name;

  const categories = uniqueSortedStrings(manifest.contributions.categories);
  const capabilities = uniqueSortedStrings(manifest.contributions.capabilities);
  const skills = uniqueSortedStrings(manifest.contributions.skills);
  const permissions = uniqueSortedStrings(manifest.permissions);
  const tools = uniqueSortedStrings(manifest.contributions.tools);
  const readme: CatalogueReadme | null =
    input.readme?.metadata.excerpt != null
      ? { url: input.readme.url, excerpt: input.readme.metadata.excerpt }
      : null;

  const docsUrl = input.readme?.metadata.documentationUrl ?? normaliseHomepage(repository.homepage);
  const iconUrl = input.readme?.metadata.logoUrl ?? input.fallbackLogoUrl;

  return {
    id: manifest.id,
    slug: derivePluginSlug(manifest.id),
    name: manifest.name,
    description: manifest.description,
    version: manifest.version,
    publisher: manifest.publisher,
    sdkVersion: manifest.sdkVersion,
    entryAssembly: manifest.entryAssembly,
    entryType: manifest.entryType,
    lastUpdated: repository.pushedAt || repository.updatedAt,
    docsUrl,
    iconUrl,
    readme,
    repository: {
      owner,
      name: repositoryName,
      fullName: `${owner}/${repositoryName}`,
      url: repository.htmlUrl,
      defaultBranch: repository.defaultBranch,
      manifestPath,
      subdirectory: manifestSubdirectory(manifestPath),
      commitSha: commit.sha,
      updatedAt: repository.updatedAt,
      archived: repository.archived,
      license: repository.license,
      homepage: normaliseHomepage(repository.homepage),
    },
    installation: buildInstallation({
      owner,
      repository: repositoryName,
      ref: commit.sha,
      refName: repository.defaultBranch,
      manifestPath,
      permissions,
      skills,
    }),
    categories,
    tags: normaliseTopics(repository.topics),
    skills,
    capabilities,
    tools,
    fileTypes: uniqueSortedStrings(manifest.contributions.fileTypes),
    fileHandlers: uniqueSortedStrings(manifest.contributions.fileHandlers),
    enrichers: uniqueSortedStrings(manifest.contributions.enrichers),
    contextProviders: uniqueSortedStrings(manifest.contributions.contextProviders),
    resources: uniqueSortedStrings(manifest.contributions.resources),
    dependencies: sortDependencies(
      manifest.dependencies.map((dependency) => ({
        id: dependency.id,
        version: dependency.version,
        optional: dependency.optional,
      })),
    ),
    permissions,
  };
}

/**
 * Sorts completed plugin entries by slug, then identifier, using code-unit
 * comparison so repeated runs produce byte-identical ordering.
 */
export function sortPlugins(plugins: readonly CataloguePlugin[]): CataloguePlugin[] {
  return [...plugins].sort(
    (left, right) => compareText(left.slug, right.slug) || compareText(left.id, right.id),
  );
}
