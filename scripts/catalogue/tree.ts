/**
 * Repository-tree inspection helpers.
 *
 * These functions operate only on tree metadata already fetched from GitHub;
 * they decide which manifest, README and logo files are worth downloading.
 */

import { compareText } from "../../src/domain/catalogue/contract";
import type { GitHubTreeEntry } from "./types";

const IGNORED_DIRECTORY_NAMES = new Set([
  ".git",
  "bin",
  "obj",
  "dist",
  "build",
  "coverage",
  "node_modules",
  "tests",
  "test",
  "__tests__",
  "samples",
  "examples",
  "fixtures",
]);

const README_BASENAME_PATTERN = /^readme(?:\.md|\.markdown|\.txt)?$/i;
const PLUGIN_MANIFEST_PATTERN = /\.plugin\.json$/i;
const LOGO_BASENAME_PATTERN = /^(logo|icon)\.(svg|png|webp|jpe?g)$/i;

function pathSegments(filePath: string): string[] {
  return filePath.split("/").filter((segment) => segment.length > 0);
}

/** Returns true for test fixtures, build outputs and dependency trees. */
export function isIgnoredTreePath(filePath: string): boolean {
  return pathSegments(filePath).some((segment) => {
    const lower = segment.toLowerCase();
    return IGNORED_DIRECTORY_NAMES.has(lower) || (lower.startsWith(".") && lower !== ".github");
  });
}

function depthOf(filePath: string): number {
  return pathSegments(filePath).length;
}

/** Finds every candidate `*.plugin.json` manifest path in deterministic order. */
export function findManifestPaths(entries: readonly GitHubTreeEntry[]): string[] {
  return entries
    .filter(
      (entry) =>
        entry.type === "blob" &&
        !isIgnoredTreePath(entry.path) &&
        PLUGIN_MANIFEST_PATTERN.test(entry.path),
    )
    .map((entry) => entry.path)
    .sort(compareText);
}

/**
 * Selects the primary README path, preferring a root README, then the
 * shallowest `README.md`, then code-unit path order.
 */
export function findReadmePath(entries: readonly GitHubTreeEntry[]): string | null {
  const candidates = entries.filter(
    (entry) =>
      entry.type === "blob" &&
      !isIgnoredTreePath(entry.path) &&
      README_BASENAME_PATTERN.test(entry.path.split("/").at(-1) ?? ""),
  );

  candidates.sort((left, right) => {
    const depthDifference = depthOf(left.path) - depthOf(right.path);
    if (depthDifference !== 0) return depthDifference;

    const leftStandard = left.path.split("/").at(-1)?.toLowerCase() === "readme.md" ? 0 : 1;
    const rightStandard = right.path.split("/").at(-1)?.toLowerCase() === "readme.md" ? 0 : 1;
    if (leftStandard !== rightStandard) return leftStandard - rightStandard;

    return compareText(left.path, right.path);
  });

  return candidates[0]?.path ?? null;
}

/** Coordinates for resolving a README logo URL against repository tree paths. */
export interface LogoTrackingContext {
  readonly rawBaseUrl: string;
  readonly owner: string;
  readonly repository: string;
  readonly ref: string;
}

/**
 * Returns true only when a README logo URL points to a raw asset inside the
 * same repository snapshot and that blob exists in the tree metadata.
 * External or broken README image references are ignored so the UI never
 * requests an asset that cannot resolve in production.
 */
export function isTrackedLogoUrl(
  logoUrl: string,
  context: LogoTrackingContext,
  entries: readonly GitHubTreeEntry[],
): boolean {
  try {
    const baseUrl = new URL(
      `${context.rawBaseUrl.replace(/\/+$/, "")}/${encodeURIComponent(context.owner)}/${encodeURIComponent(context.repository)}/${encodeURIComponent(context.ref)}/`,
    );
    const candidate = new URL(logoUrl);
    if (candidate.origin !== baseUrl.origin || !candidate.pathname.startsWith(baseUrl.pathname)) {
      return false;
    }

    const encodedPath = candidate.pathname.slice(baseUrl.pathname.length);
    let decodedPath: string;
    try {
      decodedPath = decodeURIComponent(encodedPath);
    } catch {
      return false;
    }

    return entries.some((entry) => entry.type === "blob" && entry.path === decodedPath);
  } catch {
    return false;
  }
}

function logoSuffixScore(filePath: string): number {
  const basename = filePath.split("/").at(-1)?.toLowerCase() ?? "";
  if (basename === "logo.svg") return 0;
  if (basename === "logo.png") return 1;
  if (basename === "icon.svg") return 2;
  if (basename === "icon.png") return 3;
  if (basename.endsWith(".webp")) return 4;
  return 5;
}

/**
 * Fallback logo lookup when the README does not reference one directly.
 * Prefers `logo.svg`, then shallower and alphabetically earlier paths.
 */
export function findLogoPath(entries: readonly GitHubTreeEntry[]): string | null {
  const candidates = entries.filter(
    (entry) =>
      entry.type === "blob" &&
      !isIgnoredTreePath(entry.path) &&
      LOGO_BASENAME_PATTERN.test(entry.path.split("/").at(-1) ?? ""),
  );

  candidates.sort(
    (left, right) =>
      logoSuffixScore(left.path) - logoSuffixScore(right.path) ||
      depthOf(left.path) - depthOf(right.path) ||
      compareText(left.path, right.path),
  );

  return candidates[0]?.path ?? null;
}
