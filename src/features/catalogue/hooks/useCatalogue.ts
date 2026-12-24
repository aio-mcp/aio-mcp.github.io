import { useContext } from "react";
import { CatalogueContext, type CatalogueContextValue } from "../catalogue-context";

/** Accesses the catalogue state and retry action from inside the provider. */
export function useCatalogue(): CatalogueContextValue {
  const context = useContext(CatalogueContext);
  if (context === null) {
    throw new Error("useCatalogue must be used within a CatalogueProvider.");
  }
  return context;
}
