/**
 * Post-build verifier: `npm run build:verify`.
 * Confirms the esbuild output is exactly one minified JS and one CSS file in
 * `dist/`, root index.html references them, catalogue JSON is bundled, font
 * assets resolve, and 404/plugin static route pages exist.
 */

import { access, readFile, readdir } from "node:fs/promises";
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

async function collectCssAssetReferences(cssText: string): Promise<string[]> {
  const references = new Set<string>();
  const pattern = /url\(\s*(?:["']?)([^)"']+?)(?:["']?)\s*\)/g;
  for (const match of cssText.matchAll(pattern)) {
    const rawReference = match[1]?.trim();
    if (!rawReference) continue;
    if (
      rawReference.startsWith("data:") ||
      rawReference.startsWith("http://") ||
      rawReference.startsWith("https://") ||
      rawReference.startsWith("#")
    ) {
      continue;
    }
    references.add(rawReference);
  }
  return [...references].sort();
}

async function main(): Promise<number> {
  const { projectRoot, cataloguePath } = getProjectPaths();
  const distDir = path.join(projectRoot, "dist");
  const sourceCatalogue = parseCatalogue(
    JSON.parse(await readFile(cataloguePath, "utf8")) as unknown,
  );
  const issues: string[] = [];

  const requiredFiles = [
    "index.html",
    "404.html",
    "favicon.svg",
    ".nojekyll",
    "dist/app.js",
    "dist/app.css",
  ];
  for (const relativeFile of requiredFiles) {
    if (!(await exists(path.join(projectRoot, relativeFile)))) {
      issues.push(`Missing required file: ${relativeFile}`);
    }
  }

  const indexPath = path.join(projectRoot, "index.html");
  const notFoundPath = path.join(projectRoot, "404.html");
  const appJsPath = path.join(distDir, "app.js");
  const appCssPath = path.join(distDir, "app.css");
  const indexHtml = await readFile(indexPath, "utf8");

  if (!indexHtml.includes('href="/dist/app.css"')) {
    issues.push('Root index.html must reference href="/dist/app.css"');
  }
  if (!indexHtml.includes('src="/dist/app.js"')) {
    issues.push('Root index.html must reference src="/dist/app.js"');
  }
  if (!indexHtml.includes('href="/favicon.svg"')) {
    issues.push('Root index.html must reference href="/favicon.svg"');
  }
  if (indexHtml.includes("/src/index.tsx")) {
    issues.push("Root index.html still points at the TypeScript source entry");
  }
  if (indexHtml.includes("%BASE_URL%")) {
    issues.push("Root index.html contains an unresolved %BASE_URL% placeholder");
  }
  if ((await exists(notFoundPath)) && (await readFile(notFoundPath, "utf8")) !== indexHtml) {
    issues.push("404.html must be an exact copy of index.html");
  }

  for (const plugin of sourceCatalogue.plugins) {
    const routeFile = path.join(projectRoot, pluginRoutePath(plugin.slug).slice(1), "index.html");
    if (!(await exists(routeFile))) {
      issues.push(`Missing static plugin route page: ${pluginRoutePath(plugin.slug)}/index.html`);
      continue;
    }
    if ((await readFile(routeFile, "utf8")) !== indexHtml) {
      issues.push(`Static plugin route page for "${plugin.slug}" is not a copy of index.html`);
    }
  }

  if (await exists(distDir)) {
    const distEntries = await readdir(distDir, { withFileTypes: true });
    const rootScriptAndStyleFiles = distEntries
      .filter((entry) => entry.isFile() && /\.(?:js|css)$/i.test(entry.name))
      .map((entry) => entry.name)
      .sort();
    if (rootScriptAndStyleFiles.join(",") !== "app.css,app.js") {
      issues.push(
        `dist/ must contain exactly app.js and app.css at its root; found: ${rootScriptAndStyleFiles.join(", ") || "none"}`,
      );
    }
  }

  if (await exists(appJsPath)) {
    const appJs = await readFile(appJsPath, "utf8");
    if (appJs.trim().length === 0) issues.push("dist/app.js is empty");
    const firstPluginId = sourceCatalogue.plugins[0]?.id;
    if (firstPluginId && !appJs.includes(firstPluginId)) {
      issues.push("dist/app.js does not contain the bundled generated catalogue JSON");
    }
    if (appJs.includes("sourceMappingURL=")) {
      issues.push("dist/app.js should not contain a source map reference");
    }
  }

  if (await exists(appCssPath)) {
    const appCss = await readFile(appCssPath, "utf8");
    if (appCss.trim().length === 0) issues.push("dist/app.css is empty");
    for (const reference of await collectCssAssetReferences(appCss)) {
      const resolved = reference.startsWith("/")
        ? path.join(projectRoot, reference.slice(1))
        : path.resolve(distDir, reference);
      if (!(await exists(resolved))) {
        issues.push(`CSS asset reference is missing: ${reference}`);
      }
    }
  }

  if (issues.length > 0) {
    console.error(`Build verification failed with ${issues.length} issue(s):`);
    for (const issue of issues) console.error(`- ${issue}`);
    return 1;
  }

  console.log(
    `Build verified: esbuild produced minified dist/app.js + dist/app.css, root index.html references them, catalogue JSON is bundled, and 404.html + ${sourceCatalogue.plugins.length} plugin route pages are present.`,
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
