# AIO-MCP Organisation Website

The public website for the [AIO-MCP](https://github.com/aio-mcp) organisation, deployed to **https://aio-mcp.github.io/**.

Built with **React 19 + TypeScript + Vite + react-router-dom**. The plugin catalogue is regenerated automatically from the `aio-mcp` GitHub organisation by an executable script — no manual catalogue entries and no per-plugin React pages.

## Architecture

| Concern             | Location                             | Responsibility                                                                                                                                                                                                                  |
| ------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalogue generator | `scripts/catalogue/`                 | Discovers repositories via GitHub REST API, fetches only required files, validates manifests, derives install commands, writes `public/data/plugins.json` and `reports/catalogue-report.json`. Never clones repositories.       |
| Shared contract     | `src/domain/catalogue/`              | Catalogue types, deterministic slug derivation, runtime validation, pure search/filter/sort queries and permission descriptions.                                                                                                |
| React frontend      | `src/`                               | Loads only the generated `data/plugins.json` relative to the deployment base; renders home, searchable catalogue, shared plugin detail pages, install modal, hierarchical docs and 404 fallback. Never calls GitHub at runtime. |
| Documentation       | `src/features/docs/`                 | Independent local Markdown guides, navigation tree and rendering. Not generated from the plugin catalogue.                                                                                                                      |
| GitHub Actions      | `.github/workflows/deploy-pages.yml` | Manual `workflow_dispatch` job: generate → validate JSON → validate identifiers/routes → typecheck/lint/tests → build → verify static routes → deploy Pages.                                                                    |

## Quick start

Requires Node.js 22 or newer.

```bash
npm install
npm run catalogue:generate   # optional GITHUB_TOKEN/GH_TOKEN raises API limits
npm run dev                  # http://localhost:5173/
```

The repository includes a generated `public/data/plugins.json` snapshot for immediate local development. Refresh it before building if plugin repositories have changed.

## Catalogue generation

```bash
npm run catalogue:generate
```

The script performs a full reconstruction on every successful run:

1. Lists every public repository in `aio-mcp` through the GitHub REST API, following pagination.
2. Excludes the core repository (`aio-mcp/core`, configurable through `CATALOGUE_EXCLUDED_REPOS`). No plugin repository names are hardcoded.
3. Resolves each repository's default branch to an immutable commit and reads its tree metadata.
4. Finds every `*.plugin.json` manifest (for example root `aio.plugin.json`, `modules/AioPlugin/Source/aio.plugin.json` or `extensions/github/aio.plugin.json`), ignoring tests, samples and build output directories.
5. Fetches each manifest and README directly from the pinned commit over raw-content URLs. Repositories are never cloned.
6. Validates each manifest, extracts a plain-text README excerpt, documentation link and logo reference (pinned to the commit), and derives the install command:
   `aio-mcp install github:<owner>/<repo>@<commit>[#subdirectory] [--grant] [--trust]`.
7. Sorts plugins and normalised arrays deterministically, adds a schema version and timestamps, and validates the candidate catalogue with the shared validator.
8. Writes the candidate to a temporary file, re-reads and validates those exact bytes, then atomically renames it over `public/data/plugins.json`.
9. Writes a structured `reports/catalogue-report.json` describing discovered, processed, excluded, unavailable and invalid-manifest repositories, retrieval failures, warnings and errors.

### Failure handling

Every repository is processed even when another fails. The command exits non-zero and **does not replace the previous catalogue** when any repository cannot be retrieved, a manifest is invalid, duplicate plugin identifiers/slugs occur, the candidate fails validation, or no valid plugins are found. README retrieval/extraction problems are non-fatal warnings because manifest fields are authoritative. This prevents a transient GitHub failure from publishing an incomplete site.

README logo references are kept only when the referenced blob exists in the repository snapshot; missing or external logo references become warnings and fall back to deterministic monogram marks, so the built site never requests broken icons.

### Environment variables

| Variable                                                   | Default        | Purpose                                                                                         |
| ---------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------- |
| `GITHUB_TOKEN` / `GH_TOKEN`                                | unset          | Optional token to raise GitHub API rate limits. Never logged or written to output.              |
| `GITHUB_ORG`                                               | `aio-mcp`      | Organisation whose repositories are discovered.                                                 |
| `CATALOGUE_EXCLUDED_REPOS`                                 | `core`         | Comma-separated repository names excluded before discovery (for example the core runtime repo). |
| `CATALOGUE_HTTP_TIMEOUT_MS`                                | `15000`        | Per-request timeout.                                                                            |
| `CATALOGUE_MAX_ATTEMPTS`                                   | `3`            | Attempts for network errors, `429` and `5xx` responses.                                         |
| `CATALOGUE_RETRY_BASE_MS` / `CATALOGUE_MAX_RETRY_DELAY_MS` | `500` / `8000` | Exponential backoff bounds.                                                                     |
| `CATALOGUE_PER_PAGE`                                       | `100`          | Page size for repository listing.                                                               |

### Generated catalogue shape

`public/data/plugins.json` contains `schemaVersion`, `generatedAt`, `source` metadata and a slug-sorted `plugins` array. Each plugin includes manifest identity (`id`, `slug`, `name`, `description`, `version`, `publisher`, `sdkVersion`, `entryAssembly`, `entryType`), repository snapshot details, `installation`, `categories`, `tags`, `skills`, `capabilities`, `tools`, `fileTypes`, `fileHandlers`, `enrichers`, `contextProviders`, `resources`, `dependencies`, `permissions`, `docsUrl`, `iconUrl` and a `readme` summary. Missing optional metadata uses `null` or empty arrays — nothing is invented.

## Frontend routes

| Route                      | Page                                                                                                                                                                                                                                                                                                                                                 |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                        | Home page with a centred responsive hero, live ecosystem stats, outcome-focused use cases, the three pillar plugins, platform principles and a documentation callout.                                                                                                                                                                                |
| `/plugins`                 | Searchable catalogue: search name/description/tags, base category filters (Design, Engineering, Version Control, Code Intelligence) with framework/specialty child filters, sorting, result count and empty/error/loading states. Filters sync to URL parameters (for example `/plugins?base=engineering&category=software.typescript-engineering`). |
| `/plugins/:slug`           | One shared app-store-style template for every generated plugin. Slugs are derived from plugin identifiers by removing the leading `aio.` (for example `/plugins/code-intelligence`, `/plugins/experience-intelligence`, `/plugins/vcs-intelligence`, `/plugins/vcs-intelligence.github`).                                                            |
| `/docs` → `/docs/overview` | Independent documentation section with collapsible hierarchical tree, Markdown content, on-page table of contents and previous/next links.                                                                                                                                                                                                           |
| `/docs/:docId`             | Individual documentation guide.                                                                                                                                                                                                                                                                                                                      |
| any unmatched path         | Styled 404 page rendered by `react-router-dom` through the `404.html` fallback.                                                                                                                                                                                                                                                                      |

Every plugin detail page includes capabilities, available expertise (skills), dependencies (linked when present in the catalogue), declared permissions with explanations, package facts and installation details. The **Install plugin** modal displays the generated command, copy-to-clipboard action, permission list and trust warning, with focus trapping, Escape handling, scroll lock and focus restoration.

## GitHub Pages deployment

The workflow is `.github/workflows/deploy-pages.yml` and is triggered manually with **workflow_dispatch**.

1. Check out the website repository only and install with `npm ci`.
2. Run `npm run catalogue:generate` with `GITHUB_TOKEN` scoped to that step only.
3. Upload `reports/catalogue-report.json` as an artifact (even on failure).
4. Validate the generated catalogue JSON, plugin identifiers and routes.
5. Run typecheck, lint, formatting check, tests and the production build.
6. Verify `dist/404.html`, `dist/plugins/<slug>/index.html`, copied JSON and root-relative assets.
7. Configure Pages and upload the artifact in the build job (`contents: read`, `pages: read`).
8. Deploy in a separate job that alone receives `pages: write` and `id-token: write`.

The workflow has `permissions: {}` at the top level, no repository tokens are passed into Vite build variables, and any failed generation or validation stops before deployment.

**One-time repository setting:** in GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**. Then run **Actions → Refresh catalogue and deploy to GitHub Pages → Run workflow**. No `CNAME` is used because the site is served from `https://aio-mcp.github.io/`.

### Base path and fallback

- Vite `base` is `/`; built HTML references root-relative `/assets/...` files, which resolve correctly at `https://aio-mcp.github.io/` and from nested fallback routes.
- Fonts are bundled from `@fontsource-variable` packages into hashed `/assets/` files. No development-machine paths are used.
- A small Vite build plugin (`scripts/build/github-pages-plugin.ts`) copies the final `index.html` to `dist/404.html` and to `dist/plugins/<slug>/index.html` for every plugin in the generated catalogue.
- Known plugin URLs get static entry files; any other deep link, including documentation guides on refresh, is served `404.html`, where the SPA boots and React Router renders the correct page or the styled 404 view.
- `public/.nojekyll` is included so GitHub Pages serves all generated assets.

## Adding, updating or removing a plugin

1. Create or update a valid plugin repository in the `aio-mcp` organisation with an `aio.plugin.json` manifest (root or nested).
2. Trigger the **Refresh catalogue and deploy to GitHub Pages** workflow.
3. The generator rediscovers the entire organisation, updates `plugins.json`, validates it, builds the site and deploys.
4. The plugin appears in the catalogue, home featured/category sections update, and `/plugins/<slug>` exists automatically. Removed plugins disappear on the next successful run.

No manual JSON edits, React pages or workflow changes are required.

## Scripts

| Command                                 | Description                                                                            |
| --------------------------------------- | -------------------------------------------------------------------------------------- |
| `npm run dev`                           | Start the Vite development server.                                                     |
| `npm run catalogue:generate`            | Regenerate `public/data/plugins.json` and `reports/catalogue-report.json` from GitHub. |
| `npm run catalogue:validate`            | Validate generated JSON against the shared contract, including deterministic ordering. |
| `npm run routes:validate`               | Validate plugin identifiers, derived slugs, unique routes and pinned install commands. |
| `npm run typecheck`                     | `tsc --noEmit` with strict compiler options.                                           |
| `npm run lint` / `npm run format:check` | ESLint and Prettier checks.                                                            |
| `npm test`                              | Vitest unit, generator, validator and React Testing Library tests.                     |
| `npm run build`                         | Typecheck and produce `dist/` with `404.html` and static plugin route entries.         |
| `npm run build:verify`                  | Verify built fallback, plugin page files, catalogue copy and root-relative assets.     |
| `npm run check`                         | Run validation, typecheck, lint, format check, tests, build and build verification.    |

## Project structure

```text
scripts/
  catalogue/                  # modular generator: config, GitHub client, tree, manifest, README, installation, builder, publish
  build/github-pages-plugin.ts
  generate-catalogue.ts
  validate-catalogue.ts
  validate-routes.ts
  verify-build.ts
src/
  index.tsx                   # entry point (fonts, global styles, App)
  App.tsx                     # thin provider + router + route table
  components/
    ui/<Name>/                # shared primitives; colocated .module.css and index.ts
    layout/<Name>/            # header, footer, shared layout
    ScrollToTop/
  features/
    catalogue/                # API boundary, context, provider, loading/error components, hook
    plugins/
      components/<Name>/      # plugin cards, filters, detail sections, install modal (colocated styles/tests)
      hooks/usePluginFilters.ts
    home/
      components/<Name>/
      featured-plugins.ts
    docs/
      components/<Name>/      # sidebar, article renderer, ToC, pager
      content/*.md            # independent documentation guides
      docs-content.ts, docs-navigation.ts, markdown-headings.ts
  pages/
    HomePage/ PluginsPage/ PluginDetailPage/ DocsPage/ NotFoundPage/
  domain/catalogue/           # shared types, validation, queries, permissions, slug helpers
  hooks/useCopyToClipboard.ts
  lib/format.ts
  styles/global.css           # design tokens, reset, utilities
tests/
  fixtures/                   # shared catalogue fixtures
  catalogue/                  # generator/client/parser/atomic-publish tests
  setup.ts
```

All TypeScript is documented with intent comments and public API doc comments. React components follow one-component-per-folder conventions with colocated CSS Modules, tests and public `index.ts` exports.

## Validation and tests

```bash
npm run check
```

The test suite covers manifest parsing, README metadata extraction, GitHub pagination/retry/rate-limit/tree expansion, catalogue builder discovery/failure isolation, deterministic output, atomic publication safety, shared contract validation, queries, documentation navigation/content, filter interactions, install modal accessibility/clipboard/focus behaviour, and catalogue loading/search/filter/error/retry flows.
