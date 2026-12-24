/**
 * React context holding the fetch-once catalogue state.
 * Kept separate from the provider component for Fast Refresh boundaries.
 */

import { createContext } from "react";
import type { PluginCatalogue } from "@/domain/catalogue/contract";

/** Loading, ready and error states for the generated catalogue. */
export type CatalogueState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly catalogue: PluginCatalogue }
  | { readonly status: "error"; readonly message: string };

/** Value shared by the catalogue provider and consumer hook. */
export interface CatalogueContextValue {
  readonly state: CatalogueState;
  readonly retry: () => void;
}

export const CatalogueContext = createContext<CatalogueContextValue | null>(null);
