The plugin catalogue on this site is not edited by hand. A generator rebuilds it from the current state of the `aio-mcp` GitHub organisation, esbuild bundles it into the static application, and a manual GitHub Actions workflow validates and deploys the result to GitHub Pages.

## Separation of responsibilities

Three parts of the repository have distinct jobs:

1. **Catalogue generator** (`scripts/catalogue/`) — discovers repositories, fetches only required files, validates manifests, derives installation commands, validates the candidate catalogue and writes a structured report.
2. **esbuild static build** (`scripts/build-site.ts`) — bundles `src/index.tsx`, React, CSS Modules, fonts, documentation Markdown and the generated `public/data/plugins.json` into minified `dist/app.js` and `dist/app.css`; writes root `404.html` and static plugin route pages.
3. **React frontend** (`src/`) — consumes the bundled catalogue JSON and renders the home page, searchable catalogue, shared plugin pages, installation dialogs and documentation. It makes no runtime GitHub calls and no runtime fetch for catalogue data.
4. **GitHub Actions** (`.github/workflows/deploy-pages.yml`) — runs the generator, validates JSON and routes, runs checks, bundles with esbuild, verifies the output, stages the complete static root and deploys it to GitHub Pages with job-scoped least privilege.

## What a generation run does

1. Lists every public repository in the organisation through the GitHub REST API, following pagination completely.
2. Excludes the core repository (`aio-mcp/core`) by configuration. No plugin repository names are hardcoded.
3. Resolves each repository's default branch to an immutable commit and reads its tree metadata.
4. Finds every `*.plugin.json` manifest, ignoring tests, samples and build output directories. This is how nested manifests such as `modules/AioPlugin/Source/aio.plugin.json` and `extensions/github/aio.plugin.json` are discovered.
5. Fetches each manifest and README directly from the pinned commit using raw-content URLs — repositories are never cloned.
6. Validates the manifest, extracts a README excerpt, documentation link and logo reference, and derives the install command (`github:owner/repo@commit[#subdirectory] --grant --trust`).
7. Sorts plugins, tags, skills, capabilities and dependencies deterministically, adds a schema version and timestamps, and validates the candidate catalogue.
8. Writes the candidate JSON to a temporary file in the destination directory, validates those exact bytes, and only then atomically renames it over `public/data/plugins.json`.

## esbuild static bundle

`npm run build` validates the generated catalogue and runs esbuild with `bundle: true`, `format: "iife"`, `splitting: false` and `minify: true`. The result is one JS file and one CSS file at the root of `dist/`:

- `dist/app.js` — the complete minified React application with the catalogue JSON, Markdown docs and library code inlined;
- `dist/app.css` — the complete minified stylesheet, with fonts emitted to `dist/assets/`.

The root `index.html` points directly to `/dist/app.css` and `/dist/app.js` and to `/favicon.svg`. No `.tsx` source path is served to the browser. The build also writes `404.html` as an exact copy of `index.html` and creates `plugins/<slug>/index.html` for every plugin slug.

## Failure handling

Every repository is processed even if another repository fails. The generator writes `reports/catalogue-report.json` containing discovered, processed, excluded, unavailable and invalid-manifest counts plus detailed diagnostics.

If any repository cannot be retrieved, a manifest is invalid, duplicate plugin identifiers or slugs appear, or the candidate catalogue fails validation, the command exits non-zero and **does not replace the previously published catalogue**. A transient GitHub failure can therefore never publish an incomplete site.

README retrieval failures are non-fatal warnings because manifest fields are authoritative. README logo references are kept only when the referenced blob exists in the repository snapshot; otherwise a deterministic monogram is used so no broken icon is requested.

## GitHub Actions workflow

The Pages workflow is triggered manually with `workflow_dispatch`. It:

1. checks out only the website repository and installs Node.js dependencies with `npm ci`;
2. runs `npm run catalogue:generate` with the workflow token in an environment variable (never exposed to the client bundle);
3. uploads the catalogue report artifact even when generation fails;
4. validates JSON (`catalogue:validate`) and plugin identifiers/routes (`routes:validate`);
5. runs typecheck, lint, format check and tests;
6. runs `npm run build` (esbuild → minified `dist/app.js` + `dist/app.css`, root `404.html` and static plugin pages) and `npm run build:verify`;
7. runs `npm run pages:stage` to copy `index.html`, `404.html`, `favicon.svg`, `.nojekyll`, `plugins/` and `dist/` into `.pages-artifact/`;
8. uploads the Pages artifact and deploys from a separate job that alone receives `pages: write` and `id-token: write`.

## GitHub Pages routing

The deployment root is `https://aio-mcp.github.io/`. Root `index.html` references root-relative `/dist/app.js` and `/dist/app.css`, so assets resolve correctly from the root and from nested pages. `404.html` is a copy of `index.html`; known plugin routes also have static `plugins/<slug>/index.html` entries. Direct navigation and refreshes therefore work: known plugin paths have static files, and any other deep link falls back to `404.html`, where React Router (`react-router-dom`) renders the matching page or the styled not-found view.

The compiled `dist/`, `404.html` and `plugins/` files are committed at the repository root, so branch-based GitHub Pages (`main` / root) serves the same compiled site even before the workflow runs.

## Local usage

```bash
npm install
npm run catalogue:generate
npm run catalogue:validate
npm run routes:validate
npm run build
npm run build:verify
npm run pages:stage
```

Set `GITHUB_TOKEN` (or `GH_TOKEN`) to raise API rate limits; it is optional. Use `npm run dev` to watch `src/` with esbuild and serve the site locally on `http://127.0.0.1:5173/`.

## Adding, updating or removing a plugin

Create or update a valid plugin repository in the `aio-mcp` organisation, then trigger the workflow manually. The next run rediscovers the full organisation state: new plugins get catalogue entries, cards and detail pages; changed manifests update metadata and commands; removed repositories disappear. No manual JSON edits or React page creation are required.
