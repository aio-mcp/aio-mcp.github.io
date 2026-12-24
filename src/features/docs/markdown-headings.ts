/**
 * Markdown heading helpers shared by the docs table of contents and renderer.
 */

/** A heading entry shown in the on-page table of contents. */
export interface DocsTocEntry {
  readonly id: string;
  readonly title: string;
  readonly level: 2 | 3;
}

/** Normalises inline Markdown formatting in heading text. */
export function normalizeHeadingText(raw: string): string {
  return raw
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Converts heading text into a stable HTML id. */
export function slugifyHeading(raw: string): string {
  return normalizeHeadingText(raw)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/**
 * Extracts level-2 and level-3 headings while ignoring fenced code blocks.
 */
export function extractTableOfContents(markdown: string): DocsTocEntry[] {
  const entries: DocsTocEntry[] = [];
  let inCodeFence = false;

  for (const line of markdown.replace(/\r\n/g, "\n").split("\n")) {
    const trimmed = line.trim();
    if (/^(```|~~~)/.test(trimmed)) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;

    const match = /^(#{2,3})\s+(.+?)\s*#*$/.exec(trimmed);
    if (!match) continue;
    const hashes = match[1] ?? "";
    const title = normalizeHeadingText(match[2] ?? "");
    if (title.length === 0) continue;

    entries.push({
      id: slugifyHeading(title),
      title,
      level: hashes.length === 2 ? 2 : 3,
    });
  }

  return entries;
}
