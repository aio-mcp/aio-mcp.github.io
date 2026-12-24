import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { githubPagesRoutesPlugin } from "./scripts/build/github-pages-plugin.ts";

// The site is hosted at the domain root: https://aio-mcp.github.io/
// `base: "/"` makes Vite emit root-relative /assets/... URLs that work from
// direct navigation and from the 404.html fallback at any nested path.
export default defineConfig({
  base: "/",
  plugins: [react(), githubPagesRoutesPlugin()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    target: "es2022",
    outDir: "dist",
    assetsDir: "assets",
    emptyOutDir: true,
    sourcemap: false,
  },
  server: {
    port: 5173,
  },
  preview: {
    port: 4173,
  },
});
