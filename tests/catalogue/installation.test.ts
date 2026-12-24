import { describe, expect, it } from "vitest";
import { buildInstallation, manifestSubdirectory } from "../../scripts/catalogue/installation";
import { derivePluginSlug } from "../../src/domain/catalogue/slug";

describe("installation command derivation", () => {
  it("derives a root install command with grant and trust flags", () => {
    const installation = buildInstallation({
      owner: "aio-mcp",
      repository: "example",
      ref: "abc123",
      refName: "main",
      manifestPath: "aio.plugin.json",
      permissions: ["FileSystemRead"],
      skills: ["example-skill"],
    });

    expect(installation.command).toBe(
      "aio-mcp install github:aio-mcp/example@abc123 --grant --trust",
    );
    expect(installation.subdirectory).toBeNull();
    expect(installation.flags).toEqual(["--grant", "--trust"]);
  });

  it("selects nested manifests with a fragment and omits unnecessary flags", () => {
    const nested = buildInstallation({
      owner: "aio-mcp",
      repository: "vcs-intelligence",
      ref: "deadbeef",
      refName: "main",
      manifestPath: "extensions/github/aio.plugin.json",
      permissions: ["GitRead"],
      skills: [],
    });
    expect(nested.command).toBe(
      "aio-mcp install github:aio-mcp/vcs-intelligence@deadbeef#extensions/github --grant",
    );
    expect(nested.subdirectory).toBe("extensions/github");

    const trustedOnly = buildInstallation({
      owner: "aio-mcp",
      repository: "experience-intelligence",
      ref: "cafe",
      refName: "main",
      manifestPath: "aio.plugin.json",
      permissions: [],
      skills: ["design-foundations"],
    });
    expect(trustedOnly.command).toBe(
      "aio-mcp install github:aio-mcp/experience-intelligence@cafe --trust",
    );
    expect(trustedOnly.flags).toEqual(["--trust"]);
  });

  it("derives readable routes from plugin identifiers", () => {
    expect(derivePluginSlug("aio.code-intelligence")).toBe("code-intelligence");
    expect(derivePluginSlug("aio.code-intelligence.typescript")).toBe(
      "code-intelligence.typescript",
    );
    expect(derivePluginSlug("aio.vcs-intelligence.github")).toBe("vcs-intelligence.github");
    expect(manifestSubdirectory("aio.plugin.json")).toBeNull();
    expect(manifestSubdirectory("modules/AioPlugin/Source/aio.plugin.json")).toBe(
      "modules/AioPlugin/Source",
    );
  });
});
