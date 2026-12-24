/**
 * Vite build plugin that emits GitHub Pages-friendly entry files:
 * - `dist/404.html` as an exact copy of `dist/index.html` for SPA fallback;
 * - `dist/plugins/<slug>/index.html` for every plugin in the generated catalogue.
 *
 * It only consumes `public/data/plugins.json`; it never discovers repositories
 * or parses plugin manifests.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Plugin } from "vite";
import { validateCatalogue } from "../../src/domain/catalogue/catalogue-validator.ts";
import type { PluginCatalogue } from "../../src/domain/catalogue/contract.ts";

async function readCatalogue(cataloguePath: string): Promise<PluginCatalogue> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await readFile(cataloguePath, "utf8")) as unknown;
  } catch (error) {
    throw new Error(
      `Unable to read generated catalogue at ${cataloguePath}. Run "npm run catalogue:generate" before building. ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  const issues = validateCatalogue(parsed, { requireSorted: true });
  if (issues.length > 0) {
    throw new Error(
      `Generated catalogue is invalid. Run "npm run catalogue:validate" for details:\n${issues.map((issue) => `- ${issue}`).join("\n")}`,
    );
  }
  return parsed as PluginCatalogue;
}

/**
 * Creates the build plugin. It runs after Vite has written the bundle and
 * copies the final HTML shell so hashed asset references stay identical.
 */
export function githubPagesRoutesPlugin(): Plugin {
  let rootDirectory = process.cwd();
  let outDirectory = "dist";

  return {
    name: "aio-mcp-github-pages-routes",
    apply: "build",
    configResolved(config) {
      rootDirectory = config.root;
      outDirectory = config.build.outDir;
    },
    async closeBundle() {
      const outDir = path.resolve(rootDirectory, outDirectory);
      const cataloguePath = path.join(rootDirectory, "public", "data", "plugins.json");
      const catalogue = await readCatalogue(cataloguePath);
      const indexPath = path.join(outDir, "index.html");
      const indexHtml = await readFile(indexPath, "utf8");

      await writeFile(path.join(outDir, "404.html"), indexHtml, "utf8");

      for (const plugin of catalogue.plugins) {
        const routeDirectory = path.join(outDir, "plugins", plugin.slug);
        await mkdir(routeDirectory, { recursive: true });
        await writeFile(path.join(routeDirectory, "index.html"), indexHtml, "utf8");
      }
    },
  };
}
