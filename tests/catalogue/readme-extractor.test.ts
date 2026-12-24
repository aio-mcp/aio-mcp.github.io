import { describe, expect, it } from "vitest";
import { extractReadmeMetadata } from "../../scripts/catalogue/readme-extractor";

const CONTEXT = {
  owner: "aio-mcp",
  repository: "example",
  ref: "abc123def4567890abc123def4567890abc123de",
  readmePath: "README.md",
  rawBaseUrl: "https://raw.githubusercontent.com",
};

const README = `<div align="center">

<img src="https://raw.githubusercontent.com/aio-mcp/example/main/docs/assets/images/logo.svg" width="400" alt="AIO Example" />

### Example plugin

[![Build](https://github.com/aio-mcp/example/actions/workflows/ci.yml/badge.svg)](https://github.com/aio-mcp/example/actions)
[![Docs](https://img.shields.io/badge/docs-example-0f766e)](https://aio-mcp.github.io/example/)

[Documentation](https://aio-mcp.github.io/example/) · [Installation](https://aio-mcp.github.io/example/install/)

</div>

---

AIO Example is an AIO MCP plugin that demonstrates deterministic example behaviour for documentation extraction tests. It provides reusable parsing and inspection helpers.

The second paragraph explains that catalogue metadata is supplementary and that manifest fields remain authoritative for structured plugin data. It should be included when the first paragraph is short.
`;

describe("extractReadmeMetadata", () => {
  it("extracts a plain-text excerpt, docs link and pinned logo URL", () => {
    const metadata = extractReadmeMetadata(README, CONTEXT);

    expect(metadata.documentationUrl).toBe("https://aio-mcp.github.io/example/");
    expect(metadata.logoUrl).toBe(
      `https://raw.githubusercontent.com/aio-mcp/example/${CONTEXT.ref}/docs/assets/images/logo.svg`,
    );
    expect(metadata.excerpt).toMatch(/^AIO Example is an AIO MCP plugin/);
    expect(metadata.excerpt).not.toContain("![");
    expect(metadata.excerpt).not.toContain("Documentation ·");
    expect(metadata.excerpt).not.toContain("```");
    expect(metadata.excerpt?.length).toBeLessThanOrEqual(621);
  });

  it("resolves relative markdown logos from nested README paths", () => {
    const metadata = extractReadmeMetadata(
      "# Nested\n\n![Logo](../assets/logo.svg)\n\nDocumentation: [Documentation](https://docs.example.test/guide)",
      { ...CONTEXT, readmePath: "docs/README.md" },
    );

    expect(metadata.logoUrl).toBe(
      `https://raw.githubusercontent.com/aio-mcp/example/${CONTEXT.ref}/assets/logo.svg`,
    );
    expect(metadata.documentationUrl).toBe("https://docs.example.test/guide");
  });

  it("ignores badge images and returns null metadata for sparse READMEs", () => {
    const metadata = extractReadmeMetadata(
      "![Build](https://img.shields.io/badge/build-passing-green)\n\nShort.",
      CONTEXT,
    );

    expect(metadata.logoUrl).toBeNull();
    expect(metadata.documentationUrl).toBeNull();
    expect(metadata.excerpt).toBeNull();
  });
});
