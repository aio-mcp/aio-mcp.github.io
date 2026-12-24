/**
 * CLI validator: `npm run catalogue:validate`.
 * Reads the published JSON and applies the shared schema and ordering rules.
 */

import { readFile } from "node:fs/promises";
import process from "node:process";
import { validateCatalogue } from "../src/domain/catalogue/catalogue-validator";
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

  const issues = validateCatalogue(parsed, { requireSorted: true });
  if (issues.length > 0) {
    console.error(`Catalogue validation failed with ${issues.length} issue(s):`);
    for (const issue of issues) console.error(`- ${issue}`);
    return 1;
  }

  const catalogue = parsed as { plugins: readonly unknown[] };
  console.log(`Catalogue JSON is valid (${catalogue.plugins.length} plugins, schema v1).`);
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
