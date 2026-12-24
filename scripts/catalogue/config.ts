/**
 * Generator configuration and deterministic project paths.
 *
 * All optional environment overrides are parsed here so the rest of the
 * pipeline receives a validated, immutable configuration object.
 */

import path from "node:path";
import { fileURLToPath } from "node:url";

/** Resolved paths used by the generator, validators and build verifier. */
export interface ProjectPaths {
  readonly projectRoot: string;
  readonly publicDir: string;
  readonly cataloguePath: string;
  readonly reportPath: string;
}

/** Fully resolved catalogue generator configuration. */
export interface GeneratorConfig extends ProjectPaths {
  readonly organization: string;
  readonly excludedRepositories: ReadonlySet<string>;
  readonly token: string | null;
  readonly apiBaseUrl: string;
  readonly rawBaseUrl: string;
  readonly requestTimeoutMs: number;
  readonly maxAttempts: number;
  readonly retryBaseDelayMs: number;
  readonly maxRetryDelayMs: number;
  readonly perPage: number;
}

type Environment = Readonly<Record<string, string | undefined>>;

/**
 * Resolves the repository root from this module when running under Node.
 * Falls back to the current working directory in non-file module contexts
 * (for example a jsdom test runner).
 */
function resolveDefaultProjectRoot(): string {
  try {
    return fileURLToPath(new URL("../..", import.meta.url));
  } catch {
    return process.cwd();
  }
}

/**
 * Resolves the published catalogue, report and static asset locations from the
 * repository root so scripts work regardless of the caller's current directory.
 */
export function getProjectPaths(projectRoot: string = resolveDefaultProjectRoot()): ProjectPaths {
  const resolvedRoot = path.resolve(projectRoot);
  const publicDir = path.join(resolvedRoot, "public");
  return {
    projectRoot: resolvedRoot,
    publicDir,
    cataloguePath: path.join(publicDir, "data", "plugins.json"),
    reportPath: path.join(resolvedRoot, "reports", "catalogue-report.json"),
  };
}

function parseBoundedInteger(
  rawValue: string | undefined,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  if (rawValue === undefined || rawValue.trim() === "") return fallback;
  const parsed = Number.parseInt(rawValue, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(maximum, Math.max(minimum, parsed));
}

function cleanBaseUrl(value: string | undefined, fallback: string): string {
  const candidate = value?.trim() || fallback;
  return candidate.replace(/\/+$/, "");
}

/**
 * Loads generator configuration from environment variables.
 *
 * Supported variables:
 * - `GITHUB_ORG` (default `aio-mcp`)
 * - `CATALOGUE_EXCLUDED_REPOS` (comma-separated, default `core`)
 * - `GITHUB_TOKEN` or `GH_TOKEN` (optional, never logged)
 * - `CATALOGUE_HTTP_TIMEOUT_MS` (default 15000)
 * - `CATALOGUE_MAX_ATTEMPTS` (default 3)
 * - `CATALOGUE_RETRY_BASE_MS` (default 500)
 * - `CATALOGUE_MAX_RETRY_DELAY_MS` (default 8000)
 * - `CATALOGUE_PER_PAGE` (default 100, capped at 100)
 */
export function loadConfig(
  env: Environment = process.env,
  projectRoot: string = resolveDefaultProjectRoot(),
): GeneratorConfig {
  const excluded = (env.CATALOGUE_EXCLUDED_REPOS ?? "core")
    .split(",")
    .map((name) => name.trim().toLowerCase())
    .filter((name) => name.length > 0);

  return {
    ...getProjectPaths(projectRoot),
    organization: env.GITHUB_ORG?.trim() || "aio-mcp",
    excludedRepositories: new Set(excluded),
    token: env.GITHUB_TOKEN?.trim() || env.GH_TOKEN?.trim() || null,
    apiBaseUrl: cleanBaseUrl(env.CATALOGUE_API_BASE_URL, "https://api.github.com"),
    rawBaseUrl: cleanBaseUrl(env.CATALOGUE_RAW_BASE_URL, "https://raw.githubusercontent.com"),
    requestTimeoutMs: parseBoundedInteger(env.CATALOGUE_HTTP_TIMEOUT_MS, 15_000, 500, 120_000),
    maxAttempts: parseBoundedInteger(env.CATALOGUE_MAX_ATTEMPTS, 3, 1, 8),
    retryBaseDelayMs: parseBoundedInteger(env.CATALOGUE_RETRY_BASE_MS, 500, 0, 30_000),
    maxRetryDelayMs: parseBoundedInteger(env.CATALOGUE_MAX_RETRY_DELAY_MS, 8_000, 0, 60_000),
    perPage: parseBoundedInteger(env.CATALOGUE_PER_PAGE, 100, 1, 100),
  };
}
