/**
 * Stages the complete static website for the GitHub Pages artifact upload.
 *
 * Because the root `index.html` references `/dist/app.js` and `/dist/app.css`,
 * the artifact must preserve the same root layout as branch-based Pages:
 * index.html, 404.html, favicon.svg, .nojekyll, plugins/ and dist/.
 */

import { cp, mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getProjectPaths } from "./catalogue/config";

const STATIC_ITEMS = [
  "index.html",
  "404.html",
  "favicon.svg",
  ".nojekyll",
  "plugins",
  "dist",
] as const;

/** Copies the deployable static site into `.pages-artifact/`. */
export async function stagePagesArtifact(): Promise<string> {
  const { projectRoot } = getProjectPaths();
  const stageDir = path.join(projectRoot, ".pages-artifact");

  await rm(stageDir, { recursive: true, force: true });
  await mkdir(stageDir, { recursive: true });

  for (const item of STATIC_ITEMS) {
    await cp(path.join(projectRoot, item), path.join(stageDir, item), { recursive: true });
  }

  return stageDir;
}

const isDirectExecution =
  process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  stagePagesArtifact()
    .then(async (stageDir) => {
      const entries = await readdir(stageDir);
      console.log(`Staged GitHub Pages artifact (${entries.sort().join(", ")})`);
    })
    .catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    });
}
