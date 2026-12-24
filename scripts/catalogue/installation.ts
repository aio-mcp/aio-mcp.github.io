/**
 * Derives reproducible AIO-MCP installation commands from manifest and
 * repository metadata using the documented `aio-mcp install github:` syntax.
 */

import type { CatalogueInstallation } from "../../src/domain/catalogue/contract";

/** Inputs required to derive an installation command. */
export interface InstallationInput {
  readonly owner: string;
  readonly repository: string;
  readonly ref: string;
  readonly refName: string;
  readonly manifestPath: string;
  readonly permissions: readonly string[];
  readonly skills: readonly string[];
}

/**
 * Returns the POSIX subdirectory containing a manifest, or null for root files.
 */
export function manifestSubdirectory(manifestPath: string): string | null {
  const lastSlash = manifestPath.lastIndexOf("/");
  return lastSlash <= 0 ? null : manifestPath.slice(0, lastSlash);
}

/**
 * Builds the installation object stored in the catalogue.
 *
 * The command pins the immutable commit SHA. `--grant` is added only when the
 * plugin declares permissions and `--trust` only when it contributes skills.
 */
export function buildInstallation(input: InstallationInput): CatalogueInstallation {
  const subdirectory = manifestSubdirectory(input.manifestPath);
  const grantsPermissions = input.permissions.length > 0;
  const trustsSkills = input.skills.length > 0;
  const flags: string[] = [];
  if (grantsPermissions) flags.push("--grant");
  if (trustsSkills) flags.push("--trust");

  const source = `github:${input.owner}/${input.repository}`;
  const fragment = subdirectory ? `#${subdirectory}` : "";
  const flagSuffix = flags.length > 0 ? ` ${flags.join(" ")}` : "";
  const command = `aio-mcp install ${source}@${input.ref}${fragment}${flagSuffix}`;

  const notes: string[] = ["Review the plugin manifest and source repository before installing."];
  if (subdirectory) {
    notes.push(`The #${subdirectory} fragment selects this plugin inside the repository.`);
  }
  if (grantsPermissions) {
    notes.push("--grant grants every permission declared in the manifest.");
  }
  if (trustsSkills) {
    notes.push("--trust marks the plugin and its skills as trusted.");
  }

  return {
    command,
    source,
    owner: input.owner,
    repository: input.repository,
    ref: input.ref,
    refName: input.refName,
    manifestPath: input.manifestPath,
    subdirectory,
    flags,
    grantsPermissions,
    trustsSkills,
    notes,
  };
}
