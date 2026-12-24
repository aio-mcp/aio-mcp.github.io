import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { publishCatalogueOutputs } from "../../scripts/catalogue/publish-output";
import type { CatalogueReport } from "../../scripts/catalogue/types";
import { ALPHA_PLUGIN, TEST_CATALOGUE, createFixtureCatalogue } from "../fixtures/catalogue";

function makeReport(overrides: Partial<CatalogueReport> = {}): CatalogueReport {
  return {
    schemaVersion: 1,
    organization: "aio-mcp",
    generatedAt: "2026-01-20T12:00:00.000Z",
    startedAt: "2026-01-20T11:59:59.000Z",
    finishedAt: "2026-01-20T12:00:00.000Z",
    status: "success",
    published: true,
    outputPath: "public/data/plugins.json",
    summary: {
      repositoriesDiscovered: 2,
      repositoriesProcessed: 2,
      repositoriesWithPlugins: 1,
      repositoriesExcluded: 1,
      repositoriesWithInvalidManifests: 0,
      repositoriesUnavailable: 0,
      validPlugins: 2,
      invalidManifests: 0,
      warnings: 0,
      errors: 0,
    },
    repositories: [],
    exclusions: [],
    invalidManifests: [],
    retrievalFailures: [],
    errors: [],
    warnings: [],
    ...overrides,
  };
}

let workspace = "";
let cataloguePath = "";
let reportPath = "";

beforeEach(async () => {
  workspace = await mkdtemp(path.join(tmpdir(), "aio-catalogue-output-"));
  cataloguePath = path.join(workspace, "public", "data", "plugins.json");
  reportPath = path.join(workspace, "reports", "catalogue-report.json");
  await mkdir(path.dirname(cataloguePath), { recursive: true });
  await writeFile(cataloguePath, `${JSON.stringify(TEST_CATALOGUE, null, 2)}\n`, "utf8");
});

afterEach(async () => {
  await rm(workspace, { recursive: true, force: true });
});

describe("publishCatalogueOutputs", () => {
  it("does not replace an existing catalogue when generation is not publishable", async () => {
    const previousContents = await readFile(cataloguePath, "utf8");
    const result = await publishCatalogueOutputs({
      cataloguePath,
      reportPath,
      catalogue: createFixtureCatalogue([ALPHA_PLUGIN]),
      report: makeReport({ status: "failed", published: false, errors: ["simulated failure"] }),
      publishable: false,
    });

    expect(result.published).toBe(false);
    expect(await readFile(cataloguePath, "utf8")).toBe(previousContents);
    const report = JSON.parse(await readFile(reportPath, "utf8")) as CatalogueReport;
    expect(report.status).toBe("failed");
    expect(report.published).toBe(false);
    const dataFiles = await readdir(path.dirname(cataloguePath));
    expect(dataFiles.some((file) => file.endsWith(".tmp"))).toBe(false);
  });

  it("writes the validated catalogue and success report atomically", async () => {
    const nextCatalogue = createFixtureCatalogue([ALPHA_PLUGIN], "2026-02-01T00:00:00.000Z");
    const result = await publishCatalogueOutputs({
      cataloguePath,
      reportPath,
      catalogue: nextCatalogue,
      report: makeReport(),
      publishable: true,
    });

    expect(result.published).toBe(true);
    const parsed = JSON.parse(await readFile(cataloguePath, "utf8")) as {
      generatedAt: string;
      plugins: unknown[];
    };
    expect(parsed.generatedAt).toBe("2026-02-01T00:00:00.000Z");
    expect(parsed.plugins).toHaveLength(1);
    const report = JSON.parse(await readFile(reportPath, "utf8")) as CatalogueReport;
    expect(report.status).toBe("success");
    expect(report.published).toBe(true);
    const dataFiles = await readdir(path.dirname(cataloguePath));
    expect(dataFiles.some((file) => file.endsWith(".tmp"))).toBe(false);
  });

  it("preserves the previous catalogue if the temporary file fails validation", async () => {
    const previousContents = await readFile(cataloguePath, "utf8");
    const invalidCatalogue = createFixtureCatalogue([ALPHA_PLUGIN, ALPHA_PLUGIN]);

    await expect(
      publishCatalogueOutputs({
        cataloguePath,
        reportPath,
        catalogue: invalidCatalogue,
        report: makeReport(),
        publishable: true,
      }),
    ).rejects.toThrow(/Temporary catalogue failed validation/);

    expect(await readFile(cataloguePath, "utf8")).toBe(previousContents);
    const report = JSON.parse(await readFile(reportPath, "utf8")) as CatalogueReport;
    expect(report.status).toBe("failed");
    expect(report.published).toBe(false);
    expect(report.errors.join("\n")).toContain("Publication failed");
    const dataFiles = await readdir(path.dirname(cataloguePath));
    expect(dataFiles.some((file) => file.endsWith(".tmp"))).toBe(false);
  });
});
