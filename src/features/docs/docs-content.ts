/**
 * Eagerly loads local documentation Markdown as raw text.
 *
 * Docs content is independent of the generated plugin catalogue and never
 * triggers runtime requests to GitHub or any other repository host.
 */

const markdownModules = import.meta.glob("./content/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Readonly<Record<string, string>>;

/**
 * Returns raw Markdown for a docs id, or null when the file is missing.
 */
export function getDocsMarkdown(docId: string): string | null {
  if (!/^[a-z0-9-]+$/.test(docId)) return null;
  return markdownModules[`./content/${docId}.md`] ?? null;
}
