/**
 * Safe output publication for the catalogue generator.
 *
 * The candidate catalogue is written to a temporary file in the destination
 * directory, re-read and validated with the shared contract, and only then
 * renamed over the published file. A failed generation therefore never
 * replaces a previously valid catalogue with incomplete or invalid output.
 */

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { PluginCatalogue } from "../../src/domain/catalogue/contract";
import { validateCatalogue } from "../../src/domain/catalogue/catalogue-validator";
import type { CatalogueReport } from "./types";

/** Inputs for one publication attempt. */
export interface PublishCatalogueOptions {
  readonly cataloguePath: string;
  readonly reportPath: string;
  readonly catalogue: PluginCatalogue;
  readonly report: CatalogueReport;
  readonly publishable: boolean;
}

/** Outcome of writing the report (and catalogue when allowed). */
export interface PublishCatalogueResult {
  readonly published: boolean;
  readonly cataloguePath: string;
  readonly reportPath: string;
}

function serializeJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function temporaryPathFor(targetPath: string): string {
  const directory = path.dirname(targetPath);
  const basename = path.basename(targetPath);
  return path.join(directory, `.${basename}.${process.pid}.${randomUUID()}.tmp`);
}

async function writeJsonAtomically(targetPath: string, value: unknown): Promise<void> {
  await mkdir(path.dirname(targetPath), { recursive: true });
  const temporaryPath = temporaryPathFor(targetPath);

  try {
    await writeFile(temporaryPath, serializeJson(value), "utf8");
    await rename(temporaryPath, targetPath);
  } finally {
    await rm(temporaryPath, { force: true });
  }
}

async function publishCatalogueAtomically(
  targetPath: string,
  catalogue: PluginCatalogue,
): Promise<void> {
  await mkdir(path.dirname(targetPath), { recursive: true });
  const temporaryPath = temporaryPathFor(targetPath);

  try {
    await writeFile(temporaryPath, serializeJson(catalogue), "utf8");

    // Validate the exact bytes that will be published, not just the in-memory
    // object, so serialisation mistakes cannot reach the frontend.
    const temporaryContents = await readFile(temporaryPath, "utf8");
    const parsed: unknown = JSON.parse(temporaryContents);
    const issues = validateCatalogue(parsed, { requireSorted: true });
    if (issues.length > 0) {
      throw new Error(
        `Temporary catalogue failed validation:\n${issues.map((issue) => `- ${issue}`).join("\n")}`,
      );
    }

    await rename(temporaryPath, targetPath);
  } finally {
    await rm(temporaryPath, { force: true });
  }
}

/**
 * Publishes the catalogue only for a publishable run and always writes a
 * structured report. Existing published files remain untouched on failure.
 */
export async function publishCatalogueOutputs(
  options: PublishCatalogueOptions,
): Promise<PublishCatalogueResult> {
  if (!options.publishable) {
    const failedReport: CatalogueReport = {
      ...options.report,
      status: "failed",
      published: false,
    };
    await writeJsonAtomically(options.reportPath, failedReport);
    return {
      published: false,
      cataloguePath: options.cataloguePath,
      reportPath: options.reportPath,
    };
  }

  try {
    await publishCatalogueAtomically(options.cataloguePath, options.catalogue);
    const publishedReport: CatalogueReport = {
      ...options.report,
      status: "success",
      published: true,
    };
    await writeJsonAtomically(options.reportPath, publishedReport);
    return {
      published: true,
      cataloguePath: options.cataloguePath,
      reportPath: options.reportPath,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const failureReport: CatalogueReport = {
      ...options.report,
      status: "failed",
      published: false,
      errors: [...options.report.errors, `Publication failed: ${message}`],
    };
    try {
      await writeJsonAtomically(options.reportPath, failureReport);
    } catch {
      // Preserve the original publication error; the report path is best-effort here.
    }
    throw error;
  }
}
