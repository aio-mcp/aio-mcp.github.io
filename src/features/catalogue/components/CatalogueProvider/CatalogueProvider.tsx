import { useCallback, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import type { PluginCatalogue } from "@/domain/catalogue/contract";
import { loadCatalogue } from "../../api";
import { CatalogueContext, type CatalogueState } from "../../catalogue-context";

/** Props for the catalogue provider; loader can be overridden in tests. */
export interface CatalogueProviderProps extends PropsWithChildren {
  readonly loader?: () => Promise<PluginCatalogue>;
}

/**
 * Loads the generated catalogue once per page load and shares it with the
 * component tree. A retry increments a request key to restart the effect.
 */
export function CatalogueProvider({ children, loader = loadCatalogue }: CatalogueProviderProps) {
  const [state, setState] = useState<CatalogueState>({ status: "loading" });
  const [requestKey, setRequestKey] = useState(0);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setRequestKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    loader()
      .then((catalogue) => {
        if (active) setState({ status: "ready", catalogue });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setState({
          status: "error",
          message:
            error instanceof Error ? error.message : "The plugin catalogue could not be loaded.",
        });
      });

    return () => {
      active = false;
    };
  }, [loader, requestKey]);

  const value = useMemo(() => ({ state, retry }), [state, retry]);

  return <CatalogueContext.Provider value={value}>{children}</CatalogueContext.Provider>;
}
