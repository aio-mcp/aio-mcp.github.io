import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { ScrollToTop } from "@/components/ScrollToTop";
import { CatalogueProvider } from "@/features/catalogue/components/CatalogueProvider";
import { CatalogueLoading } from "@/features/catalogue/components/CatalogueLoading";
import { DEFAULT_DOC_ID } from "@/features/docs/docs-navigation";
import { HomePage } from "@/pages/HomePage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PluginDetailPage } from "@/pages/PluginDetailPage";
import { PluginsPage } from "@/pages/PluginsPage";

// Documentation pulls in the Markdown renderer and GFM plugin; load that
// feature on demand so the primary catalogue experience stays lightweight.
const DocsPage = lazy(async () => {
  const module = await import("@/pages/DocsPage");
  return { default: module.DocsPage };
});

/**
 * Application composition shell: catalogue provider, browser router and the
 * thin route table pointing at page components.
 */
export function App() {
  return (
    <CatalogueProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route element={<SiteLayout />}>
            <Route index element={<HomePage />} />
            <Route path="plugins" element={<PluginsPage />} />
            <Route path="plugins/:slug" element={<PluginDetailPage />} />
            <Route path="docs" element={<Navigate to={`/docs/${DEFAULT_DOC_ID}`} replace />} />
            <Route
              path="docs/:docId"
              element={
                <Suspense
                  fallback={
                    <div className="container section">
                      <CatalogueLoading label="Loading documentation…" />
                    </div>
                  }
                >
                  <DocsPage />
                </Suspense>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </CatalogueProvider>
  );
}
