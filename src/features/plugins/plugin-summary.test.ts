import { describe, expect, it } from "vitest";
import { createFixturePlugin } from "../../../tests/fixtures/catalogue";
import { getPluginBenefit } from "./plugin-summary";

describe("getPluginBenefit", () => {
  it("explains design knowledge plugins in outcome terms", () => {
    const plugin = createFixturePlugin({
      slug: "experience-intelligence",
      name: "AIO Experience Intelligence",
      description:
        "Comprehensive design knowledge and practical guidance for LLM-driven design work.",
      categories: ["design", "design.web"],
      capabilities: [],
      skills: ["design-foundations", "accessibility"],
      permissions: [],
    });

    const benefit = getPluginBenefit(plugin);
    expect(benefit).toContain("practical design knowledge for accessible, responsive interfaces");
    expect(benefit).toContain("It contributes 2 on-demand skills");
  });

  it("explains language modules through their Code Intelligence dependency", () => {
    const plugin = createFixturePlugin({
      slug: "code-intelligence.typescript",
      name: "AIO Code Intelligence — TypeScript",
      description: "TypeScript language support for Code Intelligence.",
      categories: ["software.typescript-engineering", "software.react-engineering"],
      capabilities: ["codeintelligence.typescript.project.inspect", "codeintelligence.typescript.diagnostics"],
      skills: ["typescript-engineering", "react-engineering"],
      dependencies: [{ id: "aio.code-intelligence", version: ">=1.3.1", optional: false }],
    });

    const benefit = getPluginBenefit(plugin);
    expect(benefit).toContain("TypeScript language support to Code Intelligence");
    expect(benefit).toContain("2 deterministic capabilities");
    expect(benefit).not.toContain("—");
  });

  it("distinguishes VCS core from platform extensions", () => {
    const core = createFixturePlugin({
      slug: "vcs-intelligence",
      name: "AIO VCS Intelligence",
      description: "Version control intelligence for AIO MCP.",
      categories: ["software.version-control", "software.version-control.procedures"],
      capabilities: ["vcs.status.inspect"],
      skills: ["vcs-engineering"],
    });
    const github = createFixturePlugin({
      slug: "vcs-intelligence.github",
      name: "AIO VCS Intelligence — GitHub",
      description: "GitHub extension for VCS Intelligence.",
      categories: ["software.version-control.github"],
      capabilities: ["vcs.github.actions.inspect"],
      skills: ["vcs-github-actions"],
      dependencies: [{ id: "aio.vcs-intelligence", version: ">=1.0.0", optional: false }],
    });

    expect(getPluginBenefit(core)).toContain("ship repository changes safely");
    expect(getPluginBenefit(github)).toContain("GitHub workflows to VCS Intelligence");
  });
});
