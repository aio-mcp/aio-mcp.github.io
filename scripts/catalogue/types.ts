/**
 * Internal types shared by the catalogue generator modules.
 */

/** Repository fields consumed from the GitHub organisation repositories API. */
export interface GitHubRepositorySummary {
  readonly name: string;
  readonly fullName: string;
  readonly htmlUrl: string;
  readonly defaultBranch: string;
  readonly description: string | null;
  readonly updatedAt: string;
  readonly pushedAt: string;
  readonly topics: readonly string[];
  readonly license: string | null;
  readonly homepage: string | null;
  readonly archived: boolean;
  readonly fork: boolean;
  readonly ownerLogin: string;
}

/** Commit metadata required to pin file reads to one snapshot. */
export interface GitHubCommitSummary {
  readonly sha: string;
  readonly treeSha: string;
  readonly committedAt: string | null;
}

/** One entry from a GitHub git tree response. */
export interface GitHubTreeEntry {
  readonly path: string;
  readonly type: "blob" | "tree" | "commit";
  readonly sha: string;
}

/** Fully expanded repository file tree. */
export interface GitHubTree {
  readonly entries: readonly GitHubTreeEntry[];
  /** True only if a recursive response was truncated and could not be expanded. */
  readonly truncated: boolean;
}

/**
 * Remote repository source used by the catalogue builder.
 *
 * The interface keeps the builder testable with deterministic fakes and makes
 * the no-cloning, API-only boundary explicit.
 */
export interface RepositorySource {
  /** Lists every public repository in an organisation, handling pagination. */
  listOrganizationRepositories(organization: string): Promise<GitHubRepositorySummary[]>;
  /** Resolves a branch/ref to a commit and its root tree SHA. */
  getCommit(owner: string, repository: string, ref: string): Promise<GitHubCommitSummary>;
  /** Lists every blob path in a tree, expanding truncated trees when needed. */
  getTree(owner: string, repository: string, treeSha: string): Promise<GitHubTree>;
  /** Fetches one text file at a commit, returning null only for a 404. */
  getRawFile(
    owner: string,
    repository: string,
    ref: string,
    filePath: string,
  ): Promise<string | null>;
}

/** Structured status of one manifest processed inside a repository. */
export interface ManifestReport {
  readonly path: string;
  readonly pluginId: string | null;
  readonly status: "valid" | "invalid" | "unavailable";
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
}

/** Structured status of one discovered repository. */
export interface RepositoryReport {
  readonly name: string;
  readonly fullName: string;
  readonly url: string;
  readonly defaultBranch: string;
  readonly status: "plugins" | "excluded" | "invalid-manifest" | "unavailable";
  readonly commitSha: string | null;
  readonly manifests: readonly ManifestReport[];
  readonly warnings: readonly string[];
  readonly errors: readonly string[];
}

/** Exclusion record for the core repository and unrelated repositories. */
export interface ExclusionReport {
  readonly repository: string;
  readonly reason: "excluded-by-configuration" | "no-plugin-manifest";
  readonly detail: string;
}

/** Retrieval failure record, keeping failures visible without aborting the run. */
export interface RetrievalFailureReport {
  readonly repository: string;
  readonly path: string | null;
  readonly error: string;
}

/** Summary counters for one catalogue generation run. */
export interface CatalogueReportSummary {
  readonly repositoriesDiscovered: number;
  readonly repositoriesProcessed: number;
  readonly repositoriesWithPlugins: number;
  readonly repositoriesExcluded: number;
  readonly repositoriesWithInvalidManifests: number;
  readonly repositoriesUnavailable: number;
  readonly validPlugins: number;
  readonly invalidManifests: number;
  readonly warnings: number;
  readonly errors: number;
}

/** Structured report produced on every generation attempt. */
export interface CatalogueReport {
  readonly schemaVersion: 1;
  readonly organization: string;
  readonly generatedAt: string;
  readonly startedAt: string;
  readonly finishedAt: string;
  readonly status: "success" | "failed";
  readonly published: boolean;
  readonly outputPath: string;
  readonly summary: CatalogueReportSummary;
  readonly repositories: readonly RepositoryReport[];
  readonly exclusions: readonly ExclusionReport[];
  readonly invalidManifests: readonly {
    readonly repository: string;
    readonly path: string;
    readonly errors: readonly string[];
  }[];
  readonly retrievalFailures: readonly RetrievalFailureReport[];
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
}
