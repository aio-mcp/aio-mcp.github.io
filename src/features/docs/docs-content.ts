/**
 * Documentation content loader.
 *
 * Markdown files are imported explicitly so esbuild can bundle them as text
 * into the single application bundle. Documentation remains independent from
 * the generated plugin catalogue and never triggers runtime GitHub requests.
 */

import architecture from "./content/architecture.md";
import buildAndTest from "./content/build-and-test.md";
import catalogueAutomation from "./content/catalogue-automation.md";
import codeIntelligence from "./content/code-intelligence.md";
import experienceIntelligence from "./content/experience-intelligence.md";
import install from "./content/install.md";
import languageModules from "./content/language-modules.md";
import overview from "./content/overview.md";
import permissions from "./content/permissions.md";
import pluginManifest from "./content/plugin-manifest.md";
import publishAndInstall from "./content/publish-and-install.md";
import vcsIntelligence from "./content/vcs-intelligence.md";

const DOCS_MARKDOWN: Readonly<Record<string, string>> = {
  architecture,
  "build-and-test": buildAndTest,
  "catalogue-automation": catalogueAutomation,
  "code-intelligence": codeIntelligence,
  "experience-intelligence": experienceIntelligence,
  install,
  "language-modules": languageModules,
  overview,
  permissions,
  "plugin-manifest": pluginManifest,
  "publish-and-install": publishAndInstall,
  "vcs-intelligence": vcsIntelligence,
};

/** Returns bundled Markdown for a docs id, or null when unknown. */
export function getDocsMarkdown(docId: string): string | null {
  return DOCS_MARKDOWN[docId] ?? null;
}
