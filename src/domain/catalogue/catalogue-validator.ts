/**
 * Dependency-free runtime validation for the generated plugin catalogue.
 *
 * The same validator protects the generator before publication, the CLI
 * validation scripts and the browser when it loads `plugins.json`.
 */

import {
  CATALOGUE_SCHEMA_VERSION,
  PLUGIN_ID_PATTERN,
  PLUGIN_SLUG_PATTERN,
  compareText,
  type PluginCatalogue,
} from "./contract.ts";
import { derivePluginSlug } from "./slug.ts";

/** Options controlling how strictly a catalogue is validated. */
export interface CatalogueValidationOptions {
  /** Require plugins to be ordered by slug with code-unit comparison. */
  readonly requireSorted?: boolean;
}

/** Error thrown when a catalogue document fails validation. */
export class CatalogueValidationError extends Error {
  readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(`Invalid plugin catalogue:\n${issues.map((issue) => `- ${issue}`).join("\n")}`);
    this.name = "CatalogueValidationError";
    this.issues = issues;
  }
}

type UnknownRecord = Record<string, unknown>;

interface StringOptions {
  readonly pattern?: RegExp;
  readonly patternLabel?: string;
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function addIssue(issues: string[], path: string, message: string): void {
  issues.push(`${path}: ${message}`);
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function isIsoDate(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}

function readRequiredString(
  record: UnknownRecord,
  key: string,
  path: string,
  issues: string[],
  options: StringOptions = {},
): string | null {
  const value = record[key];
  const fieldPath = `${path}.${key}`;

  if (typeof value !== "string" || value.trim().length === 0) {
    addIssue(issues, fieldPath, "expected a non-empty string");
    return null;
  }

  if (options.pattern && !options.pattern.test(value)) {
    addIssue(issues, fieldPath, `must match ${options.patternLabel ?? "the required pattern"}`);
    return null;
  }

  return value;
}

function readNullableString(
  record: UnknownRecord,
  key: string,
  path: string,
  issues: string[],
): string | null | undefined {
  const value = record[key];
  if (value === null) return null;
  if (typeof value !== "string") {
    addIssue(issues, `${path}.${key}`, "expected a string or null");
    return undefined;
  }
  return value;
}

function readUrl(
  record: UnknownRecord,
  key: string,
  path: string,
  issues: string[],
  nullable: boolean,
): string | null | undefined {
  const fieldPath = `${path}.${key}`;
  const value = record[key];

  if (nullable && value === null) return null;

  if (typeof value !== "string" || !isHttpUrl(value)) {
    addIssue(
      issues,
      fieldPath,
      nullable ? "expected an http(s) URL or null" : "expected an http(s) URL",
    );
    return undefined;
  }

  return value;
}

function readBoolean(
  record: UnknownRecord,
  key: string,
  path: string,
  issues: string[],
): boolean | null {
  const value = record[key];
  if (typeof value !== "boolean") {
    addIssue(issues, `${path}.${key}`, "expected a boolean");
    return null;
  }
  return value;
}

function readStringArray(
  record: UnknownRecord,
  key: string,
  path: string,
  issues: string[],
): string[] {
  const fieldPath = `${path}.${key}`;
  const value = record[key];

  if (!Array.isArray(value)) {
    addIssue(issues, fieldPath, "expected an array of strings");
    return [];
  }

  const strings: string[] = [];
  value.forEach((item, index) => {
    if (typeof item !== "string" || item.trim().length === 0) {
      addIssue(issues, `${fieldPath}[${index}]`, "expected a non-empty string");
      return;
    }
    strings.push(item);
  });
  return strings;
}

function parentDirectory(filePath: string): string | null {
  const lastSlash = filePath.lastIndexOf("/");
  return lastSlash <= 0 ? null : filePath.slice(0, lastSlash);
}

function validateRepository(repository: UnknownRecord, path: string, issues: string[]): void {
  const owner = readRequiredString(repository, "owner", path, issues);
  const name = readRequiredString(repository, "name", path, issues);
  const fullName = readRequiredString(repository, "fullName", path, issues);
  const url = readUrl(repository, "url", path, issues, false);
  const defaultBranch = readRequiredString(repository, "defaultBranch", path, issues);
  const manifestPath = readRequiredString(repository, "manifestPath", path, issues);
  const subdirectory = readNullableString(repository, "subdirectory", path, issues);
  const commitSha = readRequiredString(repository, "commitSha", path, issues);
  const updatedAt = readRequiredString(repository, "updatedAt", path, issues);
  readBoolean(repository, "archived", path, issues);
  readNullableString(repository, "license", path, issues);
  readUrl(repository, "homepage", path, issues, true);

  if (owner && name && fullName && fullName !== `${owner}/${name}`) {
    addIssue(issues, `${path}.fullName`, "must equal `${owner}/${name}`");
  }
  if (fullName && url && url !== `https://github.com/${fullName}`) {
    addIssue(issues, `${path}.url`, "must be the canonical GitHub repository URL");
  }
  if (defaultBranch !== null && manifestPath !== null && subdirectory !== undefined) {
    const expectedSubdirectory = parentDirectory(manifestPath);
    if (subdirectory !== expectedSubdirectory) {
      addIssue(issues, `${path}.subdirectory`, "must match the directory containing manifestPath");
    }
  }
  if (manifestPath !== null && !manifestPath.endsWith(".plugin.json")) {
    addIssue(issues, `${path}.manifestPath`, "must point to a *.plugin.json manifest");
  }
  if (commitSha !== null && !/^[0-9a-f]{7,40}$/.test(commitSha)) {
    addIssue(issues, `${path}.commitSha`, "must be a lower-case hexadecimal commit SHA");
  }
  if (updatedAt !== null && !isIsoDate(updatedAt)) {
    addIssue(issues, `${path}.updatedAt`, "must be an ISO-8601 timestamp");
  }
}

function validateDependencies(plugin: UnknownRecord, path: string, issues: string[]): void {
  const value = plugin.dependencies;
  if (!Array.isArray(value)) {
    addIssue(issues, `${path}.dependencies`, "expected an array");
    return;
  }

  value.forEach((dependency, index) => {
    const dependencyPath = `${path}.dependencies[${index}]`;
    if (!isRecord(dependency)) {
      addIssue(issues, dependencyPath, "expected an object");
      return;
    }
    readRequiredString(dependency, "id", dependencyPath, issues, {
      pattern: PLUGIN_ID_PATTERN,
      patternLabel: "a plugin identifier",
    });
    readRequiredString(dependency, "version", dependencyPath, issues);
    readBoolean(dependency, "optional", dependencyPath, issues);
  });
}

function validateReadme(plugin: UnknownRecord, path: string, issues: string[]): void {
  const readme = plugin.readme;
  if (readme === null) return;

  if (!isRecord(readme)) {
    addIssue(issues, `${path}.readme`, "expected an object or null");
    return;
  }

  readUrl(readme, "url", `${path}.readme`, issues, false);
  readRequiredString(readme, "excerpt", `${path}.readme`, issues);
}

function validateInstallation(
  plugin: UnknownRecord,
  path: string,
  issues: string[],
  repository: UnknownRecord | null,
  permissions: readonly string[],
  skills: readonly string[],
): void {
  const installation = plugin.installation;
  const installationPath = `${path}.installation`;

  if (!isRecord(installation)) {
    addIssue(issues, installationPath, "expected an object");
    return;
  }

  const source = readRequiredString(installation, "source", installationPath, issues);
  const owner = readRequiredString(installation, "owner", installationPath, issues);
  const repositoryName = readRequiredString(installation, "repository", installationPath, issues);
  const ref = readRequiredString(installation, "ref", installationPath, issues);
  readRequiredString(installation, "refName", installationPath, issues);
  const manifestPath = readRequiredString(installation, "manifestPath", installationPath, issues);
  const subdirectory = readNullableString(installation, "subdirectory", installationPath, issues);
  const command = readRequiredString(installation, "command", installationPath, issues);
  const flags = readStringArray(installation, "flags", installationPath, issues);
  readStringArray(installation, "notes", installationPath, issues);
  const grantsPermissions = readBoolean(
    installation,
    "grantsPermissions",
    installationPath,
    issues,
  );
  const trustsSkills = readBoolean(installation, "trustsSkills", installationPath, issues);

  const repositoryOwner =
    repository && typeof repository.owner === "string" ? repository.owner : null;
  const repositoryNameFromRepo =
    repository && typeof repository.name === "string" ? repository.name : null;
  const manifestPathFromRepo =
    repository && typeof repository.manifestPath === "string" ? repository.manifestPath : null;
  const commitSha =
    repository && typeof repository.commitSha === "string" ? repository.commitSha : null;

  if (owner && repositoryOwner && owner !== repositoryOwner) {
    addIssue(issues, `${installationPath}.owner`, "must match repository.owner");
  }
  if (repositoryName && repositoryNameFromRepo && repositoryName !== repositoryNameFromRepo) {
    addIssue(issues, `${installationPath}.repository`, "must match repository.name");
  }
  if (manifestPath && manifestPathFromRepo && manifestPath !== manifestPathFromRepo) {
    addIssue(issues, `${installationPath}.manifestPath`, "must match repository.manifestPath");
  }
  if (ref && commitSha && ref !== commitSha) {
    addIssue(issues, `${installationPath}.ref`, "must match repository.commitSha");
  }
  if (
    manifestPath &&
    subdirectory !== undefined &&
    subdirectory !== parentDirectory(manifestPath)
  ) {
    addIssue(
      issues,
      `${installationPath}.subdirectory`,
      "must match the directory containing manifestPath",
    );
  }

  if (grantsPermissions !== null && grantsPermissions !== permissions.length > 0) {
    addIssue(
      issues,
      `${installationPath}.grantsPermissions`,
      "must be true exactly when the plugin declares permissions",
    );
  }
  if (trustsSkills !== null && trustsSkills !== skills.length > 0) {
    addIssue(
      issues,
      `${installationPath}.trustsSkills`,
      "must be true exactly when the plugin contributes skills",
    );
  }

  const expectedFlags: string[] = [];
  if (grantsPermissions) expectedFlags.push("--grant");
  if (trustsSkills) expectedFlags.push("--trust");
  if (
    flags.length === expectedFlags.length &&
    flags.some((flag, index) => flag !== expectedFlags[index])
  ) {
    addIssue(
      issues,
      `${installationPath}.flags`,
      "must follow the canonical --grant/--trust order",
    );
  }

  if (source && owner && repositoryName) {
    const expectedSource = `github:${owner}/${repositoryName}`;
    if (source !== expectedSource) {
      addIssue(issues, `${installationPath}.source`, `must equal ${expectedSource}`);
    }

    if (command && ref && manifestPath && subdirectory !== undefined) {
      const suffix = subdirectory ? `#${subdirectory}` : "";
      const flagSuffix = expectedFlags.length > 0 ? ` ${expectedFlags.join(" ")}` : "";
      const expectedCommand = `aio-mcp install ${expectedSource}@${ref}${suffix}${flagSuffix}`;
      if (command !== expectedCommand) {
        addIssue(issues, `${installationPath}.command`, `must equal "${expectedCommand}"`);
      }
    }
  }
}

function validatePlugin(
  value: unknown,
  path: string,
  issues: string[],
  seenIds: Set<string>,
  seenSlugs: Set<string>,
): void {
  if (!isRecord(value)) {
    addIssue(issues, path, "expected a plugin object");
    return;
  }

  const id = readRequiredString(value, "id", path, issues, {
    pattern: PLUGIN_ID_PATTERN,
    patternLabel: "a dotted plugin identifier",
  });
  const slug = readRequiredString(value, "slug", path, issues, {
    pattern: PLUGIN_SLUG_PATTERN,
    patternLabel: "a URL-safe slug",
  });
  readRequiredString(value, "name", path, issues);
  readRequiredString(value, "description", path, issues);
  const version = readRequiredString(value, "version", path, issues);
  readRequiredString(value, "publisher", path, issues);
  readRequiredString(value, "sdkVersion", path, issues);
  readRequiredString(value, "entryAssembly", path, issues);
  readRequiredString(value, "entryType", path, issues);
  const lastUpdated = readRequiredString(value, "lastUpdated", path, issues);
  readUrl(value, "docsUrl", path, issues, true);
  readUrl(value, "iconUrl", path, issues, true);

  if (version !== null && !/^\d+\.\d+\.\d+/.test(version)) {
    addIssue(issues, `${path}.version`, "must start with a semantic version");
  }
  if (lastUpdated !== null && !isIsoDate(lastUpdated)) {
    addIssue(issues, `${path}.lastUpdated`, "must be an ISO-8601 timestamp");
  }

  if (id && seenIds.has(id)) addIssue(issues, `${path}.id`, `duplicate plugin id "${id}"`);
  if (id) seenIds.add(id);

  if (slug && seenSlugs.has(slug))
    addIssue(issues, `${path}.slug`, `duplicate plugin slug "${slug}"`);
  if (slug) seenSlugs.add(slug);

  if (id && slug && derivePluginSlug(id) !== slug) {
    addIssue(issues, `${path}.slug`, "must be derived from the plugin id");
  }

  const permissions = readStringArray(value, "permissions", path, issues);
  const skills = readStringArray(value, "skills", path, issues);
  readStringArray(value, "categories", path, issues);
  readStringArray(value, "tags", path, issues);
  readStringArray(value, "capabilities", path, issues);
  readStringArray(value, "tools", path, issues);
  readStringArray(value, "fileTypes", path, issues);
  readStringArray(value, "fileHandlers", path, issues);
  readStringArray(value, "enrichers", path, issues);
  readStringArray(value, "contextProviders", path, issues);
  readStringArray(value, "resources", path, issues);
  validateDependencies(value, path, issues);
  validateReadme(value, path, issues);

  const repository = isRecord(value.repository) ? value.repository : null;
  if (repository) {
    validateRepository(repository, `${path}.repository`, issues);
  } else {
    addIssue(issues, `${path}.repository`, "expected an object");
  }

  validateInstallation(value, path, issues, repository, permissions, skills);
}

/**
 * Validates a parsed JSON value against the catalogue contract.
 *
 * @param value Unknown value, typically the result of `JSON.parse`.
 * @param options Additional semantic checks.
 * @returns A list of human-readable issues; an empty list means valid.
 */
export function validateCatalogue(
  value: unknown,
  options: CatalogueValidationOptions = {},
): string[] {
  const issues: string[] = [];

  if (!isRecord(value)) return ["catalogue: expected an object"];

  if (value.schemaVersion !== CATALOGUE_SCHEMA_VERSION) {
    addIssue(issues, "catalogue.schemaVersion", `expected ${CATALOGUE_SCHEMA_VERSION}`);
  }

  const generatedAt = readRequiredString(value, "generatedAt", "catalogue", issues);
  if (generatedAt !== null && !isIsoDate(generatedAt)) {
    addIssue(issues, "catalogue.generatedAt", "must be an ISO-8601 timestamp");
  }

  const source = value.source;
  let declaredPluginCount: number | null = null;
  if (!isRecord(source)) {
    addIssue(issues, "catalogue.source", "expected an object");
  } else {
    readRequiredString(source, "organization", "catalogue.source", issues);
    readStringArray(source, "excludedRepositories", "catalogue.source", issues);

    const repositoryCount = source.repositoryCount;
    if (
      typeof repositoryCount !== "number" ||
      !Number.isInteger(repositoryCount) ||
      repositoryCount < 0
    ) {
      addIssue(issues, "catalogue.source.repositoryCount", "expected a non-negative integer");
    }

    const pluginCount = source.pluginCount;
    if (typeof pluginCount !== "number" || !Number.isInteger(pluginCount) || pluginCount < 0) {
      addIssue(issues, "catalogue.source.pluginCount", "expected a non-negative integer");
    } else {
      declaredPluginCount = pluginCount;
    }
  }

  const plugins = value.plugins;
  if (!Array.isArray(plugins)) {
    addIssue(issues, "catalogue.plugins", "expected an array");
    return issues;
  }

  if (plugins.length === 0) {
    addIssue(issues, "catalogue.plugins", "at least one plugin is required");
  }

  if (declaredPluginCount !== null && declaredPluginCount !== plugins.length) {
    addIssue(issues, "catalogue.source.pluginCount", "must equal the number of plugins");
  }

  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  plugins.forEach((plugin, index) => {
    validatePlugin(plugin, `catalogue.plugins[${index}]`, issues, seenIds, seenSlugs);
  });

  if (options.requireSorted && plugins.length > 1) {
    for (let index = 1; index < plugins.length; index += 1) {
      const previous = plugins[index - 1];
      const current = plugins[index];
      const previousSlug =
        isRecord(previous) && typeof previous.slug === "string" ? previous.slug : "";
      const currentSlug = isRecord(current) && typeof current.slug === "string" ? current.slug : "";
      if (compareText(previousSlug, currentSlug) > 0) {
        addIssue(issues, `catalogue.plugins[${index}]`, "plugins must be sorted by slug");
      }
    }
  }

  return issues;
}

/**
 * Parses and validates an unknown catalogue document.
 *
 * @throws {CatalogueValidationError} When any contract rule is violated.
 */
export function parseCatalogue(value: unknown): PluginCatalogue {
  const issues = validateCatalogue(value);
  if (issues.length > 0) throw new CatalogueValidationError(issues);
  return value as PluginCatalogue;
}
