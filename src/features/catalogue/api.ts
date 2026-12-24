/**
 * Catalogue source for the browser bundle.
 *
 * The generated `public/data/plugins.json` is imported directly so esbuild
 * inlines it into `dist/app.js`. The frontend therefore makes no runtime
 * requests for catalogue data and never calls GitHub.
 */

import bundledCatalogue from "../../../public/data/plugins.json";
import type { PluginCatalogue } from "@/domain/catalogue/contract";
import { parseCatalogue } from "@/domain/catalogue/catalogue-validator";

/**
 * Validates and returns the build-time bundled catalogue.
 * The async signature keeps the provider's loading/error state handling intact.
 */
export async function loadCatalogue(): Promise<PluginCatalogue> {
  return parseCatalogue(bundledCatalogue);
}
