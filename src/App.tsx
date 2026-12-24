import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { ScrollToTop } from "@/components/ScrollToTop";
import { CatalogueProvider } from "@/features/catalogue/components/CatalogueProvider";
import { DEFAULT_DOC_ID } from "@/features/docs/docs-navigation";
import { DocsPage } from "@/pages/DocsPage";
import { HomePage } from "@/pages/HomePage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PluginDetailPage } from "@/pages/PluginDetailPage";
import { PluginsPage } from "@/pages/PluginsPage";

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
            <Route path="docs/:docId" element={<DocsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </CatalogueProvider>
  );
}
