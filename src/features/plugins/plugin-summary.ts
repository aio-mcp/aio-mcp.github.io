/**
 * Plain-language benefit summaries derived only from generated catalogue data.
 *
 * These sentences help non-developers understand what a plugin enables without
 * adding hand-maintained per-plugin copy to the generated JSON. The manifest
 * description remains authoritative and is shown on the detail page.
 */

import type { CataloguePlugin } from "@/domain/catalogue/contract";
import { formatCategoryLabel, getCategoryBaseId } from "@/domain/catalogue/queries";

function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? singular : pluralForm;
}

function supportSentence(plugin: CataloguePlugin): string {
  const capabilities = plugin.capabilities.length;
  const skills = plugin.skills.length;

  if (capabilities > 0 && skills > 0) {
    return `It provides ${capabilities} deterministic ${plural(capabilities, "capability", "capabilities")} and ${skills} on-demand ${plural(skills, "skill", "skills")}.`;
  }
  if (capabilities > 0) {
    return `It provides ${capabilities} deterministic ${plural(capabilities, "capability", "capabilities")}.`;
  }
  if (skills > 0) {
    return `It contributes ${skills} on-demand ${plural(skills, "skill", "skills")}.`;
  }
  return "It adds structured knowledge to the runtime.";
}

function firstSentence(text: string): string {
  const trimmed = text.trim();
  const match = /^(.+?[.!?])(?:\s|$)/.exec(trimmed);
  return (match?.[1] ?? trimmed).trim();
}

function languageModuleLabel(plugin: CataloguePlugin): string | null {
  const dependsOnCodeIntelligence = plugin.dependencies.some(
    (dependency) => dependency.id === "aio.code-intelligence",
  );
  if (!dependsOnCodeIntelligence || plugin.id === "aio.code-intelligence") return null;

  const engineeringCategory = plugin.categories.find(
    (category) =>
      category.startsWith("software.") &&
      category.endsWith("-engineering") &&
      getCategoryBaseId(category) === "engineering",
  );
  if (!engineeringCategory) return null;

  return formatCategoryLabel(engineeringCategory).replace(/ Engineering$/i, "");
}

function versionControlBenefit(plugin: CataloguePlugin): string {
  const categories = plugin.categories;
  if (categories.some((category) => category.endsWith(".github"))) {
    return "Adds GitHub workflows to VCS Intelligence — repositories, pull requests, Actions, Pages and security.";
  }
  if (categories.some((category) => category.endsWith(".gitlab"))) {
    return "Adds GitLab workflows to VCS Intelligence — projects, merge requests, CI/CD pipelines and security.";
  }
  return "Helps the model inspect, review and ship repository changes safely with deterministic Git operations.";
}

/**
 * Returns a concise, non-developer-friendly explanation of what the plugin
 * enables. Uses category, dependency and contribution facts from the catalogue.
 */
export function getPluginBenefit(plugin: CataloguePlugin): string {
  const baseCategories = new Set(plugin.categories.map((category) => getCategoryBaseId(category)));

  const languageLabel = languageModuleLabel(plugin);
  if (languageLabel) {
    return `Adds ${languageLabel} language support to Code Intelligence, including project inspection, diagnostics and engineering guidance. ${supportSentence(plugin)}`;
  }

  if (plugin.id === "aio.code-intelligence") {
    return `Gives the model a language-aware view of a codebase — symbols, references, diagnostics and safe edits — backed by deterministic tools. ${supportSentence(plugin)}`;
  }

  if (baseCategories.has("design")) {
    return `Gives the model practical design knowledge for accessible, responsive interfaces — without adding executable tools. ${supportSentence(plugin)}`;
  }

  if (baseCategories.has("version-control")) {
    return `${versionControlBenefit(plugin)} ${supportSentence(plugin)}`;
  }

  if (baseCategories.has("engineering")) {
    return `Adds specialist engineering guidance and deterministic checks to the AIO MCP runtime. ${supportSentence(plugin)}`;
  }

  if (baseCategories.has("code-intelligence")) {
    return `Extends Code Intelligence with specialist authoring guidance and reusable framework knowledge. ${supportSentence(plugin)}`;
  }

  return firstSentence(plugin.description);
}
