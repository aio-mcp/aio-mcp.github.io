/**
 * CLI entry point: `npm run catalogue:generate`.
 *
 * Environment: optional `GITHUB_TOKEN` / `GH_TOKEN` raises GitHub API limits.
 * The command exits non-zero and preserves the previous catalogue when any
 * retrieval or validation error occurs.
 */

import process from "node:process";
import { buildCatalogue } from "./catalogue/catalogue-builder";
import { loadConfig } from "./catalogue/config";
import { GitHubClient } from "./catalogue/github-client";
import { publishCatalogueOutputs } from "./catalogue/publish-output";

async function main(): Promise<number> {
  const config = loadConfig(process.env);
  console.log(
    `AIO-MCP catalogue generator: organisation=${config.organization}, auth=${config.token ? "token" : "anonymous"}`,
  );

  const source = GitHubClient.fromConfig(config);
  const result = await buildCatalogue({ config, source });
  const publishResult = await publishCatalogueOutputs({
    cataloguePath: config.cataloguePath,
    reportPath: config.reportPath,
    catalogue: result.catalogue,
    report: result.report,
    publishable: result.publishable,
  });

  const { summary } = result.report;
  console.log(
    `Repositories: discovered=${summary.repositoriesDiscovered}, processed=${summary.repositoriesProcessed}, excluded=${summary.repositoriesExcluded}, unavailable=${summary.repositoriesUnavailable}, invalidManifests=${summary.repositoriesWithInvalidManifests}`,
  );
  console.log(
    `Plugins: valid=${summary.validPlugins}, invalidManifests=${summary.invalidManifests}, warnings=${summary.warnings}, errors=${summary.errors}`,
  );

  for (const warning of result.report.warnings) {
    console.warn(`warning: ${warning}`);
  }
  for (const error of result.report.errors) {
    console.error(`error: ${error}`);
  }

  console.log(`Report written to ${publishResult.reportPath}`);
  if (!publishResult.published) {
    console.error(
      "Catalogue was NOT published. The previously published catalogue, if any, was left unchanged.",
    );
    return 1;
  }

  console.log(
    `Published ${summary.validPlugins} plugins to ${result.report.outputPath} (${publishResult.cataloguePath})`,
  );
  return 0;
}

main()
  .then((exitCode) => {
    process.exitCode = exitCode;
  })
  .catch((error: unknown) => {
    console.error(
      `Catalogue generation failed unexpectedly: ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exitCode = 1;
  });
