/**
 * Production build entry point: `npm run build`.
 *
 * Uses esbuild to bundle `src/index.tsx` and every imported dependency,
 * generated plugin catalogue JSON, documentation Markdown and CSS into exactly:
 * - `dist/app.js`  (minified React application bundle)
 * - `dist/app.css` (minified stylesheet, with font assets under dist/assets)
 *
 * It also copies the root `index.html` to `404.html` and to each generated
 * plugin route (`plugins/<slug>/index.html`) so branch-based GitHub Pages and
 * the GitHub Actions artifact share the same static structure.
 */

import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build, type BuildOptions } from "esbuild";
import { parseCatalogue } from "../src/domain/catalogue/catalogue-validator";
import type { PluginCatalogue } from "../src/domain/catalogue/contract";
import { getProjectPaths } from "./catalogue/config";

/** Options for the esbuild production/development compiler. */
export interface SiteBuildOptions {
  readonly minify?: boolean;
  readonly logLevel?: BuildOptions["logLevel"];
  /** Override output directory (dev server uses `.dev-dist` so `dist/` stays production-built). */
  readonly outdir?: string;
}

/** Outcome of a static site build. */
export interface SiteBuildResult {
  readonly catalogue: PluginCatalogue;
  readonly distDir: string;
  readonly outputFiles: readonly string[];
}

/** Creates the esbuild configuration for the single application entry point. */
export function createEsbuildOptions(
  projectRoot: string,
  options: SiteBuildOptions = {},
): BuildOptions {
  const distDir = options.outdir ?? path.join(projectRoot, "dist");
  return {
    absWorkingDir: projectRoot,
    entryPoints: { app: path.join(projectRoot, "src/index.tsx") },
    outdir: distDir,
    bundle: true,
    splitting: false,
    format: "iife",
    platform: "browser",
    target: ["es2022"],
    minify: options.minify ?? true,
    sourcemap: false,
    jsx: "automatic",
    legalComments: "none",
    metafile: true,
    logLevel: options.logLevel ?? "info",
    define: {
      "process.env.NODE_ENV": '"production"',
    },
    loader: {
      ".module.css": "local-css",
      ".css": "css",
      ".json": "json",
      ".md": "text",
      ".woff2": "file",
      ".woff": "file",
      ".ttf": "file",
      ".otf": "file",
      ".svg": "file",
      ".png": "file",
      ".jpg": "file",
      ".jpeg": "file",
      ".webp": "file",
    },
    entryNames: "[name]",
    assetNames: "assets/[name]-[hash]",
  };
}

async function readGeneratedCatalogue(cataloguePath: string): Promise<PluginCatalogue> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await readFile(cataloguePath, "utf8")) as unknown;
  } catch (error) {
    throw new Error(
      `Unable to read ${cataloguePath}. Run "npm run catalogue:generate" before building. ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  return parseCatalogue(parsed);
}

async function writeGeneratedHtmlPages(
  projectRoot: string,
  catalogue: PluginCatalogue,
): Promise<void> {
  const indexHtml = await readFile(path.join(projectRoot, "index.html"), "utf8");
  if (!indexHtml.includes("/dist/app.js") || !indexHtml.includes("/dist/app.css")) {
    throw new Error(
      "Root index.html must reference /dist/app.css and /dist/app.js produced by esbuild.",
    );
  }

  await writeFile(path.join(projectRoot, "404.html"), indexHtml, "utf8");

  const pluginsDir = path.join(projectRoot, "plugins");
  await rm(pluginsDir, { recursive: true, force: true });
  for (const plugin of catalogue.plugins) {
    const routeDir = path.join(pluginsDir, plugin.slug);
    await mkdir(routeDir, { recursive: true });
    await writeFile(path.join(routeDir, "index.html"), indexHtml, "utf8");
  }
}

/**
 * Builds the esbuild bundle and regenerates static route HTML files.
 */
export async function buildSite(options: SiteBuildOptions = {}): Promise<SiteBuildResult> {
  const { projectRoot, cataloguePath } = getProjectPaths();
  const distDir = path.join(projectRoot, "dist");
  const catalogue = await readGeneratedCatalogue(cataloguePath);

  await rm(distDir, { recursive: true, force: true });
  await mkdir(distDir, { recursive: true });

  const result = await build(createEsbuildOptions(projectRoot, options));
  const outputFiles = Object.keys(result.metafile?.outputs ?? {}).sort();

  await writeGeneratedHtmlPages(projectRoot, catalogue);
  return { catalogue, distDir, outputFiles };
}

const isDirectExecution =
  process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  buildSite()
    .then(({ catalogue, outputFiles }) => {
      console.log(
        `Built ${catalogue.plugins.length} plugin routes and ${outputFiles.length} esbuild outputs into dist/ (minified app.js + app.css).`,
      );
    })
    .catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    });
}
