import { describe, expect, it } from "vitest";
import { getDocsMarkdown } from "./docs-content";
import { DOCS_NAVIGATION, findDocLocation } from "./docs-navigation";
import { extractTableOfContents, slugifyHeading } from "./markdown-headings";

describe("documentation data", () => {
  it("resolves every navigation item to local Markdown content", () => {
    const items = DOCS_NAVIGATION.flatMap((group) => group.items);
    expect(items.length).toBeGreaterThanOrEqual(10);
    for (const item of items) {
      const markdown = getDocsMarkdown(item.id);
      expect(markdown, `missing docs content for ${item.id}`).not.toBeNull();
      expect(markdown?.trim().length).toBeGreaterThan(100);
    }
  });

  it("provides previous and next neighbours in reading order", () => {
    const location = findDocLocation("install");
    expect(location?.item.title).toBe("Install AIO-MCP");
    expect(location?.group.title).toBe("Start here");
    expect(location?.previous?.id).toBe("overview");
    expect(location?.next?.id).toBe("architecture");
    expect(findDocLocation("does-not-exist")).toBeNull();
  });

  it("extracts level-2 and level-3 headings while ignoring code fences", () => {
    const markdown = [
      "Intro text",
      "## First section",
      "### Nested **heading**",
      "```bash",
      "## Not a heading",
      "```",
      "## Install & configure",
    ].join("\n");

    expect(extractTableOfContents(markdown)).toEqual([
      { id: "first-section", title: "First section", level: 2 },
      { id: "nested-heading", title: "Nested heading", level: 3 },
      { id: "install-and-configure", title: "Install & configure", level: 2 },
    ]);
    expect(slugifyHeading("Install & configure")).toBe("install-and-configure");
  });

  it("rejects unsafe documentation identifiers", () => {
    expect(getDocsMarkdown("../overview")).toBeNull();
  });
});
