import { useCallback, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { loadCatalogue } from "../../api";
import { CatalogueContext, type CatalogueState } from "../../catalogue-context";

/**
 * Fetches the generated catalogue once per page load and shares it with the
 * component tree. A retry increments a request key to restart the effect.
 */
export function CatalogueProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<CatalogueState>({ status: "loading" });
  const [requestKey, setRequestKey] = useState(0);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setRequestKey((current) => current + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    loadCatalogue(controller.signal)
      .then((catalogue) => {
        if (active) setState({ status: "ready", catalogue });
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        setState({
          status: "error",
          message:
            error instanceof Error ? error.message : "The plugin catalogue could not be loaded.",
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [requestKey]);

  const value = useMemo(() => ({ state, retry }), [state, retry]);

  return <CatalogueContext.Provider value={value}>{children}</CatalogueContext.Provider>;
}
