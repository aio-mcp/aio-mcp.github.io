The plugin catalogue on this site is not edited by hand. A generator rebuilds it from the current state of the `aio-mcp` GitHub organisation, and a manual GitHub Actions workflow validates and deploys the result to GitHub Pages.

## Separation of responsibilities

Three parts of the repository have distinct jobs:

1. **Catalogue generator** (`scripts/catalogue/`) — discovers repositories, fetches only required files, validates manifests, derives installation commands, validates the candidate catalogue and writes a structured report.
2. **React frontend** (`src/`) — reads the generated `data/plugins.json`, provides search, filtering, sorting, plugin pages and installation dialogs. It never calls GitHub during normal use.
3. **GitHub Actions** (`.github/workflows/deploy-pages.yml`) — runs the generator, validates JSON and routes, runs checks, builds the site and deploys it to GitHub Pages with job-scoped least privilege.

## What a generation run does

1. Lists every public repository in the organisation through the GitHub REST API, following pagination completely.
2. Excludes the core repository (`aio-mcp/core`) by configuration. No plugin repository names are hardcoded.
3. Resolves each repository's default branch to an immutable commit and reads its tree metadata.
4. Finds every `*.plugin.json` manifest, ignoring tests, samples and build output directories. This is how nested manifests such as `modules/AioPlugin/Source/aio.plugin.json` and `extensions/github/aio.plugin.json` are discovered.
5. Fetches each manifest and README directly from the pinned commit using raw-content URLs — repositories are never cloned.
6. Validates the manifest against the ecosystem contract, extracts a README excerpt, documentation link and logo reference, and derives the install command (`github:owner/repo@commit[#subdirectory] --grant --trust`).
7. Sorts plugins, tags, skills, capabilities and dependencies deterministically, adds a schema version and generation timestamp, and validates the candidate catalogue.
8. Writes the candidate JSON to a temporary file in the destination directory, validates those exact bytes, and only then atomically renames it over `public/data/plugins.json`.

## Failure handling

Every repository is processed even if another repository fails. The generator writes `reports/catalogue-report.json` containing discovered, processed, excluded, unavailable and invalid-manifest counts plus detailed diagnostics.

If any repository cannot be retrieved, a manifest is invalid, duplicate plugin identifiers or slugs appear, or the candidate catalogue fails validation, the command exits non-zero and **does not replace the previously published catalogue**. A transient GitHub failure can therefore never publish an incomplete site.

README retrieval failures are treated as non-fatal warnings because manifest fields are authoritative; the affected plugin still gets an entry, just without the supplementary excerpt or metadata.

## GitHub Actions workflow

The Pages workflow is triggered manually with `workflow_dispatch`. It:

1. checks out only the website repository and installs Node.js dependencies with `npm ci`;
2. runs `npm run catalogue:generate` with the workflow token in an environment variable (never exposed to Vite or the built site);
3. uploads the catalogue report artifact even when generation fails;
4. validates JSON (`catalogue:validate`) and plugin identifiers/routes (`routes:validate`);
5. runs typecheck, lint, tests and the production build;
6. verifies `dist/404.html`, static `dist/plugins/<slug>/index.html` route entries and root-relative assets;
7. uploads the Pages artifact and deploys from a separate job that alone receives `pages: write` and `id-token: write`.

## GitHub Pages routing

The deployment root is `https://aio-mcp.github.io/`, so Vite uses `base: "/"`. The build plugin copies the final `index.html` to `404.html` and to each plugin's route directory. Direct navigation and refreshes therefore work: known plugin routes have static entry files, and any other deep link falls back to `404.html`, where React Router (`react-router-dom`) renders the matching page or a styled not-found view.

## Local usage

```bash
npm install
npm run catalogue:generate
npm run catalogue:validate
npm run routes:validate
npm run build
npm run build:verify
```

Set `GITHUB_TOKEN` (or `GH_TOKEN`) to raise API rate limits; it is optional. The same generator and validators run locally and in CI.

## Adding, updating or removing a plugin

Create or update a valid plugin repository in the `aio-mcp` organisation, then trigger the workflow manually. The next run rediscovers the full organisation state: new plugins get catalogue entries, cards and detail pages; changed manifests update metadata and commands; removed repositories disappear. No manual JSON edits or React page creation are required.
