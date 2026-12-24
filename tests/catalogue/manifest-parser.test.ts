import { describe, expect, it } from "vitest";
import { parsePluginManifest } from "../../scripts/catalogue/manifest-parser";

function baseManifest(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "aio.example.tools",
    name: "AIO Example Tools",
    version: "1.2.0",
    description: "Example plugin used by generator tests.",
    publisher: "aio-plugins",
    sdkVersion: "1.0.0",
    entryAssembly: "Example.dll",
    entryType: "Example.Plugin",
    permissions: ["FileSystemRead"],
    contributions: {
      categories: ["software.example"],
      capabilities: ["example.run"],
      skills: ["example-skill"],
    },
    ...overrides,
  };
}

describe("parsePluginManifest", () => {
  it("parses a complete manifest into the validated shape", () => {
    const result = parsePluginManifest(
      JSON.stringify(
        baseManifest({
          dependencies: [
            { id: "aio.code-intelligence", version: ">=1.3.1", optional: false },
            { id: "aio.optional", version: ">=1.0.0", optional: true },
          ],
          permissions: ["FileSystemRead", "ProcessExecution"],
          contributions: {
            categories: ["software.example"],
            capabilities: ["example.run"],
            skills: ["example-skill"],
            contextProviders: ["example.context"],
            tools: ["example_tool"],
          },
          unknownField: true,
        }),
      ),
    );

    expect(result.errors).toEqual([]);
    expect(result.manifest).not.toBeNull();
    expect(result.manifest?.id).toBe("aio.example.tools");
    expect(result.manifest?.dependencies).toEqual([
      { id: "aio.code-intelligence", version: ">=1.3.1", optional: false },
      { id: "aio.optional", version: ">=1.0.0", optional: true },
    ]);
    expect(result.manifest?.contributions.contextProviders).toEqual(["example.context"]);
    expect(result.manifest?.contributions.tools).toEqual(["example_tool"]);
    expect(result.manifest?.contributions.resources).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  it("treats optional fields gracefully with actionable warnings", () => {
    const manifest = baseManifest({
      permissions: undefined,
      contributions: { unknownKey: ["value"] },
      dependencies: [{ id: "aio.code-intelligence", version: ">=1.0.0" }],
    });
    const result = parsePluginManifest(JSON.stringify(manifest));

    expect(result.errors).toEqual([]);
    expect(result.manifest?.permissions).toEqual([]);
    expect(result.manifest?.dependencies[0]?.optional).toBe(false);
    expect(result.warnings).toEqual(
      expect.arrayContaining([
        "dependencies[0].optional: omitted; defaulting to false",
        "permissions: omitted; assuming no declared permissions",
        "contributions.unknownKey: unknown contribution field was ignored",
      ]),
    );
  });

  it("reports invalid JSON and non-object roots", () => {
    expect(parsePluginManifest("{not json").manifest).toBeNull();
    expect(parsePluginManifest("[]").errors).toContain(
      "manifest: root value must be a JSON object",
    );
  });

  it("collects field-level validation errors instead of throwing", () => {
    const result = parsePluginManifest(
      JSON.stringify(
        baseManifest({
          id: "Not Valid!",
          version: "1.0",
          name: "",
          dependencies: [{ id: "bad", version: "" }],
          permissions: "FileSystemRead",
          contributions: { skills: ["ok", 42] },
        }),
      ),
    );

    expect(result.manifest).toBeNull();
    expect(result.errors).toEqual(
      expect.arrayContaining([
        "id: must be a dotted lower-case plugin identifier",
        "version: must be a semantic version",
        "name: expected a non-empty string",
        "dependencies[0].id: must be a dotted plugin identifier",
        "dependencies[0].version: expected a non-empty string",
        "permissions: expected an array of strings",
        "contributions.skills[1]: expected a non-empty string",
      ]),
    );
  });
});
