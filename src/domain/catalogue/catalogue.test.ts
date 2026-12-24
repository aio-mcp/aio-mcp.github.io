import { describe, expect, it } from "vitest";
import {
  filterPlugins,
  findPluginBySlug,
  formatCategoryLabel,
  getCatalogueStats,
  getCategoryFacets,
  getCategoryGroups,
  pluginMatchesCategories,
  pluginMatchesQuery,
} from "./queries";
import { derivePluginSlug, pluginRoutePath } from "./slug";
import { validateCatalogue, parseCatalogue, CatalogueValidationError } from "./catalogue-validator";
import {
  ALPHA_PLUGIN,
  BETA_PLUGIN,
  TEST_CATALOGUE,
  createFixtureCatalogue,
  createFixturePlugin,
} from "../../../tests/fixtures/catalogue";

describe("plugin slug derivation", () => {
  it("strips the aio namespace and preserves nested segments", () => {
    expect(derivePluginSlug("aio.code-intelligence")).toBe("code-intelligence");
    expect(derivePluginSlug("aio.vcs-intelligence.github")).toBe("vcs-intelligence.github");
    expect(derivePluginSlug("aio.code-intelligence.typescript")).toBe(
      "code-intelligence.typescript",
    );
    expect(pluginRoutePath("code-intelligence")).toBe("/plugins/code-intelligence");
  });
});

describe("catalogue queries", () => {
  it("searches name, description and tags with multiple tokens", () => {
    expect(pluginMatchesQuery(ALPHA_PLUGIN, "alpha")).toBe(true);
    expect(pluginMatchesQuery(ALPHA_PLUGIN, "repository workflows")).toBe(true);
    expect(pluginMatchesQuery(ALPHA_PLUGIN, "accessibility")).toBe(false);
    expect(pluginMatchesQuery(BETA_PLUGIN, "accessibility design")).toBe(true);
  });

  it("matches any selected category and ignores category filtering when none selected", () => {
    expect(pluginMatchesCategories(BETA_PLUGIN, [])).toBe(true);
    expect(pluginMatchesCategories(BETA_PLUGIN, ["design"])).toBe(true);
    expect(pluginMatchesCategories(BETA_PLUGIN, ["software.alpha-engineering", "design.web"])).toBe(
      true,
    );
    expect(pluginMatchesCategories(ALPHA_PLUGIN, ["design"])).toBe(false);
  });

  it("filters and sorts deterministically by name, update and capability count", () => {
    const plugins = [BETA_PLUGIN, ALPHA_PLUGIN];
    expect(
      filterPlugins(plugins, { query: "", categories: [], sort: "name" }).map((p) => p.slug),
    ).toEqual(["alpha", "beta"]);
    expect(
      filterPlugins(plugins, { query: "", categories: [], sort: "updated" }).map((p) => p.slug),
    ).toEqual(["beta", "alpha"]);
    expect(
      filterPlugins(plugins, { query: "", categories: [], sort: "capabilities" }).map(
        (p) => p.slug,
      ),
    ).toEqual(["alpha", "beta"]);
    expect(
      filterPlugins(plugins, { query: "", categories: ["design.web"], sort: "name" }).map(
        (p) => p.slug,
      ),
    ).toEqual(["beta"]);
  });

  it("builds category facets, readable labels and stats", () => {
    expect(formatCategoryLabel("software.typescript-engineering")).toBe("TypeScript Engineering");
    expect(formatCategoryLabel("design.web")).toBe("Design Web");
    expect(getCategoryFacets(TEST_CATALOGUE.plugins).map((facet) => facet.id)).toEqual([
      "software.alpha-engineering",
      "design",
      "design.web",
      "software.version-control",
    ]);
    expect(getCatalogueStats(TEST_CATALOGUE)).toEqual({
      pluginCount: 2,
      repositoryCount: 2,
      capabilityCount: 3,
      skillCount: 6,
      categoryCount: 4,
      toolCount: 0,
    });
    expect(findPluginBySlug(TEST_CATALOGUE.plugins, "alpha")?.id).toBe("aio.alpha");
    expect(findPluginBySlug(TEST_CATALOGUE.plugins, "missing")).toBeUndefined();
  });

  it("groups categories into base groups with framework and specialty children", () => {
    const gamma = createFixturePlugin({
      slug: "gamma",
      name: "AIO Gamma",
      description: "Gamma plugin covering TypeScript, React and web design.",
      categories: ["software.typescript-engineering", "software.react-engineering", "design.web"],
      tags: ["typescript"],
      capabilities: ["gamma.inspect"],
      skills: [],
      permissions: [],
    });
    const plugins = [ALPHA_PLUGIN, BETA_PLUGIN, gamma];
    const groups = getCategoryGroups(plugins);

    expect(groups.map((group) => [group.id, group.label, group.count])).toEqual([
      ["design", "Design", 2],
      ["engineering", "Engineering", 2],
      ["version-control", "Version Control", 1],
    ]);

    const engineering = groups.find((group) => group.id === "engineering");
    expect(engineering?.children.map((child) => [child.label, child.count])).toEqual([
      ["Alpha", 1],
      ["React", 1],
      ["TypeScript", 1],
    ]);
    const design = groups.find((group) => group.id === "design");
    expect(design?.children).toEqual([{ id: "design.web", label: "Web", count: 2 }]);

    expect(pluginMatchesCategories(ALPHA_PLUGIN, [], "engineering")).toBe(true);
    expect(pluginMatchesCategories(ALPHA_PLUGIN, [], "design")).toBe(false);
    expect(pluginMatchesCategories(BETA_PLUGIN, [], "design")).toBe(true);
    expect(
      filterPlugins(plugins, {
        query: "",
        baseCategory: "engineering",
        categories: [],
        sort: "name",
      }).map((plugin) => plugin.slug),
    ).toEqual(["alpha", "gamma"]);
    expect(
      filterPlugins(plugins, {
        query: "",
        baseCategory: "engineering",
        categories: ["software.react-engineering"],
        sort: "name",
      }).map((plugin) => plugin.slug),
    ).toEqual(["gamma"]);
  });
});

describe("catalogue validator", () => {
  it("accepts a valid sorted catalogue and round-trips through parseCatalogue", () => {
    expect(validateCatalogue(TEST_CATALOGUE, { requireSorted: true })).toEqual([]);
    expect(parseCatalogue(TEST_CATALOGUE)).toBe(TEST_CATALOGUE);
  });

  it("rejects duplicate slugs, mismatched install commands and unsorted plugins", () => {
    const duplicate = createFixturePlugin({
      slug: "alpha",
      name: "Duplicate Alpha",
      description: "Duplicate plugin id test.",
    });
    const duplicateIssues = validateCatalogue(createFixtureCatalogue([ALPHA_PLUGIN, duplicate]));
    expect(duplicateIssues.some((issue) => issue.includes("duplicate plugin id"))).toBe(true);
    expect(duplicateIssues.some((issue) => issue.includes("duplicate plugin slug"))).toBe(true);

    const brokenInstall = {
      ...ALPHA_PLUGIN,
      installation: { ...ALPHA_PLUGIN.installation, command: "aio-mcp install nuget:Wrong" },
    };
    const installIssues = validateCatalogue(createFixtureCatalogue([brokenInstall]));
    expect(installIssues.some((issue) => issue.includes("installation.command"))).toBe(true);

    const unsorted = createFixtureCatalogue([BETA_PLUGIN, ALPHA_PLUGIN]);
    const sortedIssues = validateCatalogue(unsorted, { requireSorted: true });
    expect(sortedIssues.some((issue) => issue.includes("sorted by slug"))).toBe(true);
  });

  it("throws a CatalogueValidationError with issue details", () => {
    expect(() => parseCatalogue({ schemaVersion: 99 })).toThrow(CatalogueValidationError);
  });
});
