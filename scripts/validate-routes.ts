/**
 * CLI validator: `npm run routes:validate`.
 * Verifies plugin identifiers, derived route slugs, route uniqueness and
 * installation command invariants before a build can publish static routes.
 */

import { readFile } from "node:fs/promises";
import process from "node:process";
import { PLUGIN_SLUG_PATTERN } from "../src/domain/catalogue/contract";
import { parseCatalogue } from "../src/domain/catalogue/catalogue-validator";
import { derivePluginSlug, pluginRoutePath } from "../src/domain/catalogue/slug";
import { getProjectPaths } from "./catalogue/config";

async function main(): Promise<number> {
  const { cataloguePath } = getProjectPaths();
  let parsed: unknown;
  try {
    parsed = JSON.parse(await readFile(cataloguePath, "utf8")) as unknown;
  } catch (error) {
    console.error(
      `Unable to read catalogue at ${cataloguePath}: ${error instanceof Error ? error.message : String(error)}`,
    );
    return 1;
  }

  let catalogue;
  try {
    catalogue = parseCatalogue(parsed);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }

  const issues: string[] = [];
  const routes = new Set<string>();

  for (const plugin of catalogue.plugins) {
    const route = pluginRoutePath(plugin.slug);
    if (!PLUGIN_SLUG_PATTERN.test(plugin.slug)) {
      issues.push(`${plugin.id}: invalid route slug "${plugin.slug}"`);
    }
    const expectedSlug = derivePluginSlug(plugin.id);
    if (plugin.slug !== expectedSlug) {
      issues.push(`${plugin.id}: slug must be "${expectedSlug}", found "${plugin.slug}"`);
    }
    if (routes.has(route)) {
      issues.push(`${plugin.id}: duplicate generated route "${route}"`);
    }
    routes.add(route);

    const install = plugin.installation;
    const githubPrefix = `github:${plugin.repository.fullName}@${plugin.repository.commitSha}`;
    if (install.source !== `github:${plugin.repository.fullName}`) {
      issues.push(`${plugin.id}: unexpected installation source "${install.source}"`);
    }
    if (install.ref !== plugin.repository.commitSha) {
      issues.push(`${plugin.id}: installation ref is not pinned to the repository commit`);
    }
    if (!install.command.startsWith(`aio-mcp install ${githubPrefix}`)) {
      issues.push(
        `${plugin.id}: installation command does not start with the immutable GitHub source`,
      );
    }
    if (!plugin.repository.url.startsWith("https://github.com/")) {
      issues.push(`${plugin.id}: repository URL is not a GitHub URL`);
    }
  }

  if (issues.length > 0) {
    console.error(`Route validation failed with ${issues.length} issue(s):`);
    for (const issue of issues) console.error(`- ${issue}`);
    return 1;
  }

  console.log(`Validated ${catalogue.plugins.length} plugin identifiers and generated routes:`);
  for (const route of [...routes].sort()) {
    console.log(`  ${route}`);
  }
  return 0;
}

main()
  .then((exitCode) => {
    process.exitCode = exitCode;
  })
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
