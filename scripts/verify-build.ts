/**
 * Post-build verifier: `npm run build:verify`.
 * Confirms GitHub Pages fallback files, generated plugin route pages, copied
 * catalogue data and root-relative built assets all exist in `dist/`.
 */

import { access, readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { parseCatalogue } from "../src/domain/catalogue/catalogue-validator";
import { getProjectPaths } from "./catalogue/config";
import { pluginRoutePath } from "../src/domain/catalogue/slug";

async function exists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function main(): Promise<number> {
  const { projectRoot, cataloguePath } = getProjectPaths();
  const distDir = path.join(projectRoot, "dist");
  const sourceCatalogue = parseCatalogue(
    JSON.parse(await readFile(cataloguePath, "utf8")) as unknown,
  );
  const issues: string[] = [];

  const requiredFiles = ["index.html", "404.html", ".nojekyll", "favicon.svg", "data/plugins.json"];
  for (const relativeFile of requiredFiles) {
    if (!(await exists(path.join(distDir, relativeFile)))) {
      issues.push(`Missing built file: dist/${relativeFile}`);
    }
  }

  const indexPath = path.join(distDir, "index.html");
  const notFoundPath = path.join(distDir, "404.html");
  if ((await exists(indexPath)) && (await exists(notFoundPath))) {
    const indexHtml = await readFile(indexPath, "utf8");
    const notFoundHtml = await readFile(notFoundPath, "utf8");
    if (notFoundHtml !== indexHtml) {
      issues.push(
        "dist/404.html must be an exact copy of dist/index.html for SPA fallback routing",
      );
    }

    const builtCatalogue = parseCatalogue(
      JSON.parse(await readFile(path.join(distDir, "data/plugins.json"), "utf8")) as unknown,
    );
    if (builtCatalogue.plugins.length !== sourceCatalogue.plugins.length) {
      issues.push("dist/data/plugins.json does not match the source catalogue plugin count");
    }

    for (const plugin of sourceCatalogue.plugins) {
      const routeFile = path.join(distDir, pluginRoutePath(plugin.slug).slice(1), "index.html");
      if (!(await exists(routeFile))) {
        issues.push(`Missing static plugin route page for ${routeFile}`);
        continue;
      }
      const routeHtml = await readFile(routeFile, "utf8");
      if (routeHtml !== indexHtml) {
        issues.push(`Static plugin route page for "${plugin.slug}" is not a copy of index.html`);
      }
    }

    // Root-relative asset references emitted with base "/" must exist on disk.
    const assetReferences = new Set<string>();
    for (const match of indexHtml.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) {
      const reference = match[1];
      if (reference) assetReferences.add(reference);
    }
    for (const reference of assetReferences) {
      const assetPath = path.join(distDir, reference.slice(1));
      if (!(await exists(assetPath))) {
        issues.push(`Referenced build asset is missing: ${reference}`);
      }
    }
  }

  if (issues.length > 0) {
    console.error(`Build verification failed with ${issues.length} issue(s):`);
    for (const issue of issues) console.error(`- ${issue}`);
    return 1;
  }

  console.log(
    `Build verified: 404.html fallback, ${sourceCatalogue.plugins.length} static plugin pages, catalogue JSON and root-relative assets are present.`,
  );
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
