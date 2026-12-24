/**
 * Parser and validator for AIO-MCP `*.plugin.json` manifests.
 *
 * Validation mirrors the actual ecosystem conventions: required package
 * identity and entry fields, optional dependencies/permissions and a
 * contributions object containing capability/skill/category arrays.
 */

import { PLUGIN_ID_PATTERN, SEMVER_PATTERN } from "../../src/domain/catalogue/contract";

/** One dependency entry from a plugin manifest. */
export interface ManifestDependency {
  readonly id: string;
  readonly version: string;
  readonly optional: boolean;
}

/** Known contribution arrays contributed by an AIO-MCP plugin manifest. */
export interface ManifestContributions {
  readonly categories: readonly string[];
  readonly capabilities: readonly string[];
  readonly skills: readonly string[];
  readonly tools: readonly string[];
  readonly fileTypes: readonly string[];
  readonly fileHandlers: readonly string[];
  readonly enrichers: readonly string[];
  readonly contextProviders: readonly string[];
  readonly resources: readonly string[];
}

/** Validated representation of an `aio.plugin.json` manifest. */
export interface ValidatedManifest {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly description: string;
  readonly publisher: string;
  readonly sdkVersion: string;
  readonly entryAssembly: string;
  readonly entryType: string;
  readonly dependencies: readonly ManifestDependency[];
  readonly permissions: readonly string[];
  readonly contributions: ManifestContributions;
}

/** Result of parsing one manifest; errors keep the repository diagnosable. */
export interface ManifestParseResult {
  readonly manifest: ValidatedManifest | null;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
}

const CONTRIBUTION_KEYS = [
  "categories",
  "capabilities",
  "skills",
  "tools",
  "fileTypes",
  "fileHandlers",
  "enrichers",
  "contextProviders",
  "resources",
] as const;

type ContributionKey = (typeof CONTRIBUTION_KEYS)[number];
type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(
  record: UnknownRecord,
  key: string,
  path: string,
  errors: string[],
): string | null {
  const value = record[key];
  if (typeof value !== "string" || value.trim().length === 0) {
    errors.push(`${path}: expected a non-empty string`);
    return null;
  }
  return value.trim();
}

function readStringArray(value: unknown, path: string, errors: string[]): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    errors.push(`${path}: expected an array of strings`);
    return [];
  }

  const values: string[] = [];
  value.forEach((item, index) => {
    if (typeof item !== "string" || item.trim().length === 0) {
      errors.push(`${path}[${index}]: expected a non-empty string`);
      return;
    }
    values.push(item.trim());
  });
  return values;
}

function parseDependencies(
  value: unknown,
  errors: string[],
  warnings: string[],
): ManifestDependency[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    errors.push("dependencies: expected an array");
    return [];
  }

  const dependencies: ManifestDependency[] = [];
  value.forEach((item, index) => {
    const itemPath = `dependencies[${index}]`;
    if (!isRecord(item)) {
      errors.push(`${itemPath}: expected an object`);
      return;
    }

    const id = readString(item, "id", `${itemPath}.id`, errors);
    if (id !== null && !PLUGIN_ID_PATTERN.test(id)) {
      errors.push(`${itemPath}.id: must be a dotted plugin identifier`);
    }

    const version = readString(item, "version", `${itemPath}.version`, errors);
    let optional = false;
    if (typeof item.optional === "boolean") {
      optional = item.optional;
    } else if (item.optional !== undefined) {
      errors.push(`${itemPath}.optional: expected a boolean`);
    } else {
      warnings.push(`${itemPath}.optional: omitted; defaulting to false`);
    }

    if (id !== null && version !== null) {
      dependencies.push({ id, version, optional });
    }
  });

  return dependencies;
}

function parseContributions(
  value: unknown,
  errors: string[],
  warnings: string[],
): ManifestContributions | null {
  if (!isRecord(value)) {
    errors.push("contributions: expected an object");
    return null;
  }

  for (const key of Object.keys(value)) {
    if (!(CONTRIBUTION_KEYS as readonly string[]).includes(key)) {
      warnings.push(`contributions.${key}: unknown contribution field was ignored`);
    }
  }

  const parsed = {} as Record<ContributionKey, string[]>;
  for (const key of CONTRIBUTION_KEYS) {
    parsed[key] = readStringArray(value[key], `contributions.${key}`, errors);
  }

  return {
    categories: parsed.categories,
    capabilities: parsed.capabilities,
    skills: parsed.skills,
    tools: parsed.tools,
    fileTypes: parsed.fileTypes,
    fileHandlers: parsed.fileHandlers,
    enrichers: parsed.enrichers,
    contextProviders: parsed.contextProviders,
    resources: parsed.resources,
  };
}

/**
 * Parses and validates an AIO-MCP manifest.
 *
 * @param rawText Raw UTF-8 JSON text fetched from the repository.
 * @returns The validated manifest when no errors were found, plus diagnostics.
 */
export function parsePluginManifest(rawText: string): ManifestParseResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  let value: unknown;
  try {
    value = JSON.parse(rawText) as unknown;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return {
      manifest: null,
      errors: [`manifest: invalid JSON (${detail})`],
      warnings,
    };
  }

  if (!isRecord(value)) {
    return {
      manifest: null,
      errors: ["manifest: root value must be a JSON object"],
      warnings,
    };
  }

  const id = readString(value, "id", "id", errors);
  if (id !== null && !PLUGIN_ID_PATTERN.test(id)) {
    errors.push("id: must be a dotted lower-case plugin identifier");
  }

  const version = readString(value, "version", "version", errors);
  if (version !== null && !SEMVER_PATTERN.test(version)) {
    errors.push("version: must be a semantic version");
  }

  const name = readString(value, "name", "name", errors);
  const description = readString(value, "description", "description", errors);
  const publisher = readString(value, "publisher", "publisher", errors);
  const sdkVersion = readString(value, "sdkVersion", "sdkVersion", errors);
  const entryAssembly = readString(value, "entryAssembly", "entryAssembly", errors);
  const entryType = readString(value, "entryType", "entryType", errors);
  const dependencies = parseDependencies(value.dependencies, errors, warnings);

  let permissions: string[] = [];
  if (value.permissions === undefined) {
    warnings.push("permissions: omitted; assuming no declared permissions");
  } else {
    permissions = readStringArray(value.permissions, "permissions", errors);
  }

  const contributions = parseContributions(value.contributions, errors, warnings);

  if (
    errors.length > 0 ||
    id === null ||
    name === null ||
    version === null ||
    description === null ||
    publisher === null ||
    sdkVersion === null ||
    entryAssembly === null ||
    entryType === null ||
    contributions === null
  ) {
    return { manifest: null, errors, warnings };
  }

  return {
    manifest: {
      id,
      name,
      version,
      description,
      publisher,
      sdkVersion,
      entryAssembly,
      entryType,
      dependencies,
      permissions,
      contributions,
    },
    errors,
    warnings,
  };
}
