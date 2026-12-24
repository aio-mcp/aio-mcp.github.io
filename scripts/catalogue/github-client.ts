/**
 * Minimal GitHub REST/raw client for the catalogue generator.
 *
 * Responsibilities are intentionally narrow: authenticated JSON requests,
 * content fetches, pagination, bounded retries, timeouts and tree expansion.
 * The client never clones repositories and never logs credentials.
 */

import { compareText } from "../../src/domain/catalogue/contract";
import type { GeneratorConfig } from "./config";
import type {
  GitHubCommitSummary,
  GitHubRepositorySummary,
  GitHubTree,
  GitHubTreeEntry,
  RepositorySource,
} from "./types";

const USER_AGENT = "aio-mcp-catalogue-generator";
const GITHUB_API_VERSION = "2022-11-28";
const MAX_REPOSITORY_PAGES = 100;

/** Dependency-injection options; production callers pass the loaded config. */
export interface GitHubClientOptions {
  readonly apiBaseUrl: string;
  readonly rawBaseUrl: string;
  readonly token: string | null;
  readonly requestTimeoutMs: number;
  readonly maxAttempts: number;
  readonly retryBaseDelayMs: number;
  readonly maxRetryDelayMs: number;
  readonly perPage: number;
  readonly fetchImpl?: typeof fetch;
  readonly sleep?: (milliseconds: number) => Promise<void>;
}

/** Error raised for a failed GitHub request without exposing secret headers. */
export class GitHubRequestError extends Error {
  readonly url: string;
  readonly status: number | null;
  readonly rateLimited: boolean;
  readonly retryable: boolean;

  constructor(
    message: string,
    options: {
      readonly url: string;
      readonly status: number | null;
      readonly rateLimited: boolean;
      readonly retryable: boolean;
      readonly cause?: unknown;
    },
  ) {
    super(message, { cause: options.cause });
    this.name = "GitHubRequestError";
    this.url = options.url;
    this.status = options.status;
    this.rateLimited = options.rateLimited;
    this.retryable = options.retryable;
  }
}

interface RawResponse {
  readonly status: number;
  readonly headers: Headers;
  readonly body: string;
  readonly url: string;
}

interface JsonResponse {
  readonly data: unknown;
  readonly headers: Headers;
}

interface RequestOptions {
  readonly accept?: string;
  readonly includeAuth?: boolean;
  readonly allowNotFound?: boolean;
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireRecord(value: unknown, label: string): UnknownRecord {
  if (!isRecord(value)) throw new Error(`GitHub response field "${label}" must be an object`);
  return value;
}

function requireString(record: UnknownRecord, key: string, label: string): string {
  const value = record[key];
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`GitHub response field "${label}.${key}" must be a non-empty string`);
  }
  return value;
}

function optionalString(record: UnknownRecord, key: string): string | null {
  const value = record[key];
  return typeof value === "string" ? value : null;
}

function stringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function parseNextLink(linkHeader: string | null): string | null {
  if (!linkHeader) return null;
  const match = /<([^>]+)>;\s*rel="next"/i.exec(linkHeader);
  return match?.[1] ?? null;
}

function isRateLimitResponse(status: number, headers: Headers): boolean {
  if (status !== 403 && status !== 429) return false;
  return headers.get("x-ratelimit-remaining") === "0" || headers.has("retry-after");
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

function parseRepositorySummary(value: unknown): GitHubRepositorySummary {
  const record = requireRecord(value, "repository");
  const owner = requireRecord(record.owner, "repository.owner");
  const licenseRecord = isRecord(record.license) ? record.license : null;
  const license =
    licenseRecord &&
    typeof licenseRecord.spdx_id === "string" &&
    licenseRecord.spdx_id !== "NOASSERTION"
      ? licenseRecord.spdx_id
      : licenseRecord && typeof licenseRecord.name === "string"
        ? licenseRecord.name
        : null;

  const homepage = optionalString(record, "homepage")?.trim() ?? "";

  return {
    name: requireString(record, "name", "repository"),
    fullName: requireString(record, "full_name", "repository"),
    htmlUrl: requireString(record, "html_url", "repository"),
    defaultBranch: requireString(record, "default_branch", "repository"),
    description: optionalString(record, "description"),
    updatedAt: requireString(record, "updated_at", "repository"),
    pushedAt:
      optionalString(record, "pushed_at") ?? requireString(record, "updated_at", "repository"),
    topics: stringArray(record.topics),
    license,
    homepage: homepage.length > 0 ? homepage : null,
    archived: record.archived === true,
    fork: record.fork === true,
    ownerLogin: requireString(owner, "login", "repository.owner"),
  };
}

function parseCommitSummary(value: unknown): GitHubCommitSummary {
  const record = requireRecord(value, "commit");
  const commit = requireRecord(record.commit, "commit.commit");
  const tree = requireRecord(commit.tree, "commit.commit.tree");
  const committer = isRecord(commit.committer) ? commit.committer : null;
  const author = isRecord(commit.author) ? commit.author : null;

  return {
    sha: requireString(record, "sha", "commit"),
    treeSha: requireString(tree, "sha", "commit.commit.tree"),
    committedAt: optionalString(committer ?? {}, "date") ?? optionalString(author ?? {}, "date"),
  };
}

function parseTreeEntries(value: unknown): GitHubTreeEntry[] {
  if (!Array.isArray(value)) throw new Error('GitHub response field "tree" must be an array');
  const entries: GitHubTreeEntry[] = [];

  for (const item of value) {
    if (!isRecord(item)) continue;
    const type = item.type;
    if (type !== "blob" && type !== "tree" && type !== "commit") continue;
    const path = optionalString(item, "path");
    const sha = optionalString(item, "sha");
    if (!path || !sha) continue;
    entries.push({ path, type, sha });
  }

  return entries;
}

function describeFailure(error: unknown, timeoutMs: number): string {
  if (error instanceof Error && error.name === "AbortError") {
    return `request timed out after ${timeoutMs}ms`;
  }
  if (error instanceof Error) return error.message;
  return String(error);
}

/**
 * GitHub API client implementing the {@link RepositorySource} port.
 */
export class GitHubClient implements RepositorySource {
  private readonly apiBaseUrl: string;
  private readonly rawBaseUrl: string;
  private readonly token: string | null;
  private readonly requestTimeoutMs: number;
  private readonly maxAttempts: number;
  private readonly retryBaseDelayMs: number;
  private readonly maxRetryDelayMs: number;
  private readonly perPage: number;
  private readonly fetchImpl: typeof fetch;
  private readonly sleep: (milliseconds: number) => Promise<void>;

  constructor(options: GitHubClientOptions) {
    this.apiBaseUrl = options.apiBaseUrl.replace(/\/+$/, "");
    this.rawBaseUrl = options.rawBaseUrl.replace(/\/+$/, "");
    this.token = options.token;
    this.requestTimeoutMs = options.requestTimeoutMs;
    this.maxAttempts = Math.max(1, options.maxAttempts);
    this.retryBaseDelayMs = Math.max(0, options.retryBaseDelayMs);
    this.maxRetryDelayMs = Math.max(0, options.maxRetryDelayMs);
    this.perPage = Math.min(100, Math.max(1, options.perPage));
    this.fetchImpl = options.fetchImpl ?? ((input, init) => fetch(input, init));
    this.sleep =
      options.sleep ??
      ((milliseconds) =>
        new Promise<void>((resolve) => {
          setTimeout(resolve, milliseconds);
        }));
  }

  /** Creates a client from the generator configuration. */
  static fromConfig(
    config: GeneratorConfig,
    overrides: Partial<GitHubClientOptions> = {},
  ): GitHubClient {
    return new GitHubClient({
      apiBaseUrl: config.apiBaseUrl,
      rawBaseUrl: config.rawBaseUrl,
      token: config.token,
      requestTimeoutMs: config.requestTimeoutMs,
      maxAttempts: config.maxAttempts,
      retryBaseDelayMs: config.retryBaseDelayMs,
      maxRetryDelayMs: config.maxRetryDelayMs,
      perPage: config.perPage,
      ...overrides,
    });
  }

  async listOrganizationRepositories(organization: string): Promise<GitHubRepositorySummary[]> {
    const firstUrl = `${this.apiBaseUrl}/orgs/${encodeURIComponent(organization)}/repos?per_page=${this.perPage}&type=public`;
    const repositories = new Map<string, GitHubRepositorySummary>();
    let page = 1;
    let nextUrl: string | null = firstUrl;

    while (nextUrl && page <= MAX_REPOSITORY_PAGES) {
      const response = await this.requestJson(nextUrl);
      if (!Array.isArray(response.data)) {
        throw new GitHubRequestError("GitHub repository listing response was not an array", {
          url: nextUrl,
          status: 200,
          rateLimited: false,
          retryable: false,
        });
      }

      for (const item of response.data) {
        const repository = parseRepositorySummary(item);
        repositories.set(repository.fullName.toLowerCase(), repository);
      }

      const linkedNext = parseNextLink(response.headers.get("link"));
      if (linkedNext) {
        nextUrl = linkedNext;
        page += 1;
      } else if (response.data.length === this.perPage && response.data.length > 0) {
        page += 1;
        nextUrl = `${firstUrl}&page=${page}`;
      } else {
        nextUrl = null;
      }
    }

    if (nextUrl) {
      throw new GitHubRequestError(
        `Repository pagination exceeded the safety limit of ${MAX_REPOSITORY_PAGES} pages`,
        { url: nextUrl, status: null, rateLimited: false, retryable: false },
      );
    }

    return [...repositories.values()].sort((left, right) =>
      compareText(left.fullName, right.fullName),
    );
  }

  async getCommit(owner: string, repository: string, ref: string): Promise<GitHubCommitSummary> {
    const url = `${this.apiBaseUrl}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}/commits/${encodeURIComponent(ref)}`;
    const response = await this.requestJson(url);
    return parseCommitSummary(response.data);
  }

  async getTree(owner: string, repository: string, treeSha: string): Promise<GitHubTree> {
    const initial = await this.fetchTree(owner, repository, treeSha, true);
    if (!initial.truncated) return initial;

    // The recursive endpoint is truncated for very large repositories. Walk
    // non-recursive trees instead so no manifest is silently missed.
    const entries = new Map<string, GitHubTreeEntry>();
    const queue: { readonly sha: string; readonly prefix: string }[] = [
      { sha: treeSha, prefix: "" },
    ];
    let cursor = 0;

    while (cursor < queue.length) {
      const current = queue[cursor];
      cursor += 1;
      if (!current) break;

      const level = await this.fetchTree(owner, repository, current.sha, false);
      for (const entry of level.entries) {
        const fullPath = current.prefix ? `${current.prefix}/${entry.path}` : entry.path;
        if (entry.type === "tree") {
          queue.push({ sha: entry.sha, prefix: fullPath });
        } else if (entry.type === "blob") {
          entries.set(fullPath, { ...entry, path: fullPath });
        }
      }
    }

    return {
      entries: [...entries.values()].sort((left, right) => compareText(left.path, right.path)),
      truncated: false,
    };
  }

  async getRawFile(
    owner: string,
    repository: string,
    ref: string,
    filePath: string,
  ): Promise<string | null> {
    const encodedPath = filePath
      .split("/")
      .map((segment) => encodeURIComponent(segment))
      .join("/");
    const url = `${this.rawBaseUrl}/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}/${encodeURIComponent(ref)}/${encodedPath}`;
    const response = await this.requestRaw(url, {
      accept: "*/*",
      includeAuth: false,
      allowNotFound: true,
    });
    return response.status === 404 ? null : response.body;
  }

  private async fetchTree(
    owner: string,
    repository: string,
    treeSha: string,
    recursive: boolean,
  ): Promise<GitHubTree> {
    const url = `${this.apiBaseUrl}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}/git/trees/${encodeURIComponent(treeSha)}${recursive ? "?recursive=1" : ""}`;
    const response = await this.requestJson(url);
    const record = requireRecord(response.data, "tree response");
    return {
      entries: parseTreeEntries(record.tree),
      truncated: record.truncated === true,
    };
  }

  private async requestJson(url: string): Promise<JsonResponse> {
    const response = await this.requestRaw(url, {
      accept: "application/vnd.github+json",
      includeAuth: true,
      allowNotFound: false,
    });

    try {
      return { data: JSON.parse(response.body) as unknown, headers: response.headers };
    } catch (error) {
      throw new GitHubRequestError(`GitHub returned invalid JSON for ${response.url}`, {
        url: response.url,
        status: response.status,
        rateLimited: false,
        retryable: false,
        cause: error,
      });
    }
  }

  private async requestRaw(url: string, options: RequestOptions): Promise<RawResponse> {
    const headers: Record<string, string> = {
      Accept: options.accept ?? "application/vnd.github+json",
      "User-Agent": USER_AGENT,
    };
    if (options.includeAuth !== false) {
      headers["X-GitHub-Api-Version"] = GITHUB_API_VERSION;
      if (this.token) headers.Authorization = `Bearer ${this.token}`;
    }

    for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.requestTimeoutMs);

      let response: Response;
      let body: string;
      try {
        response = await this.fetchImpl(url, { method: "GET", headers, signal: controller.signal });
        body = await response.text();
      } catch (error) {
        const wrapped = new GitHubRequestError(
          `GitHub request failed for ${url}: ${describeFailure(error, this.requestTimeoutMs)}`,
          { url, status: null, rateLimited: false, retryable: true, cause: error },
        );
        if (attempt >= this.maxAttempts) throw wrapped;
        await this.sleep(this.computeDelay(null, attempt));
        continue;
      } finally {
        clearTimeout(timeoutId);
      }

      if (response.ok || (options.allowNotFound && response.status === 404)) {
        return { status: response.status, headers: response.headers, body, url };
      }

      const rateLimited = isRateLimitResponse(response.status, response.headers);
      const retryable = isRetryableStatus(response.status);
      const error = new GitHubRequestError(this.describeHttpError(url, response, rateLimited), {
        url,
        status: response.status,
        rateLimited,
        retryable,
      });

      // A 403 primary rate limit is long-lived; fail fast with token guidance
      // rather than burning attempts on a reset window measured in minutes.
      if (response.status === 403 && rateLimited) throw error;
      if (!retryable || attempt >= this.maxAttempts) throw error;

      await this.sleep(this.computeDelay(response.headers, attempt));
    }

    throw new GitHubRequestError(`GitHub request exhausted retries for ${url}`, {
      url,
      status: null,
      rateLimited: false,
      retryable: false,
    });
  }

  private describeHttpError(url: string, response: Response, rateLimited: boolean): string {
    if (rateLimited) {
      const resetHeader = response.headers.get("x-ratelimit-reset");
      const resetDate =
        resetHeader && /^\d+$/.test(resetHeader)
          ? new Date(Number.parseInt(resetHeader, 10) * 1000).toISOString()
          : null;
      const resetDetail = resetDate ? ` Resets at ${resetDate}.` : "";
      return `GitHub API rate limit exceeded for ${url}.${resetDetail} Set GITHUB_TOKEN to raise the limit.`;
    }

    const remaining = response.headers.get("x-ratelimit-remaining");
    const suffix = remaining === "0" ? " (API rate limit remaining: 0)" : "";
    return `GitHub request to ${url} failed with HTTP ${response.status}${suffix}`;
  }

  private computeDelay(headers: Headers | null, attempt: number): number {
    const retryAfter = headers?.get("retry-after");
    if (retryAfter) {
      const seconds = Number.parseInt(retryAfter, 10);
      if (Number.isFinite(seconds)) {
        return Math.min(this.maxRetryDelayMs, Math.max(0, seconds * 1000));
      }
      const retryDate = Date.parse(retryAfter);
      if (!Number.isNaN(retryDate)) {
        return Math.min(this.maxRetryDelayMs, Math.max(0, retryDate - Date.now()));
      }
    }

    const exponential = this.retryBaseDelayMs * 2 ** Math.max(0, attempt - 1);
    return Math.min(this.maxRetryDelayMs, Math.max(0, exponential));
  }
}
