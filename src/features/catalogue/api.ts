/**
 * Static catalogue repository for the browser.
 *
 * The frontend reads only the generated `data/plugins.json` asset relative to
 * the Vite base URL. It never calls GitHub at runtime.
 */

import type { PluginCatalogue } from "@/domain/catalogue/contract";
import { CatalogueValidationError, parseCatalogue } from "@/domain/catalogue/catalogue-validator";

/**
 * Resolves the generated catalogue URL for the deployed base path (`/`).
 * `BASE_URL` is `/` in production, so the asset resolves to `/data/plugins.json`.
 */
export function catalogueAssetUrl(baseUrl: string = import.meta.env.BASE_URL): string {
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return `${normalizedBase}data/plugins.json`;
}

/**
 * Fetches and validates the generated catalogue once.
 *
 * @param signal Abort signal owned by the calling effect.
 * @throws {Error} With a concise, user-safe message for network or contract errors.
 */
export async function loadCatalogue(signal?: AbortSignal): Promise<PluginCatalogue> {
  let response: Response;
  try {
    response = await fetch(catalogueAssetUrl(), {
      signal,
      headers: { Accept: "application/json" },
      cache: "no-cache",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new Error(
      "Unable to load the generated plugin catalogue. Check your connection and try again.",
      { cause: error },
    );
  }

  if (!response.ok) {
    throw new Error(`The plugin catalogue request failed with HTTP ${response.status}.`);
  }

  let parsed: unknown;
  try {
    parsed = (await response.json()) as unknown;
  } catch (error) {
    throw new Error("The generated plugin catalogue is not valid JSON.", { cause: error });
  }

  try {
    return parseCatalogue(parsed);
  } catch (error) {
    if (error instanceof CatalogueValidationError) {
      throw new Error(
        "The generated plugin catalogue is invalid. Re-run catalogue generation and rebuild the site.",
        { cause: error },
      );
    }
    throw error;
  }
}
