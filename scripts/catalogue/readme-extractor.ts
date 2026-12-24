/**
 * Supplementary metadata extraction from repository README Markdown.
 *
 * README content never overrides authoritative manifest fields. This module
 * only derives a short plain-text excerpt, an authoritative documentation URL
 * and an optional logo reference, all deterministically.
 */

/** Context required to resolve relative README asset paths at a commit. */
export interface ReadmeContext {
  readonly owner: string;
  readonly repository: string;
  readonly ref: string;
  readonly readmePath: string;
  readonly rawBaseUrl: string;
}

/** Supplementary README metadata. */
export interface ReadmeMetadata {
  readonly excerpt: string | null;
  readonly documentationUrl: string | null;
  readonly logoUrl: string | null;
}

interface ImageCandidate {
  readonly index: number;
  readonly src: string;
  readonly alt: string;
}

const MAX_EXCERPT_LENGTH = 620;
const BADGE_SOURCE_PATTERN =
  /shields\.io|badgen\.net|badge|actions\/workflows|travis-ci|codecov\.io|coveralls\.io/i;
const BADGE_ALT_PATTERN = /badge|build|docs|nuget|license|version|download|coverage/i;
const DOC_LABEL_PATTERN =
  /^(documentation|docs|documentation site|plugin documentation|read the docs)$/i;

function decodeBasicEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

function dirnamePosix(filePath: string): string {
  const lastSlash = filePath.lastIndexOf("/");
  return lastSlash <= 0 ? "" : filePath.slice(0, lastSlash);
}

function pinRepositoryRawUrl(url: URL, context: ReadmeContext): string {
  if (url.hostname !== "raw.githubusercontent.com") return url.href;

  const segments = url.pathname.split("/").filter((segment) => segment.length > 0);
  if (
    segments.length < 4 ||
    segments[0]?.toLowerCase() !== context.owner.toLowerCase() ||
    segments[1]?.toLowerCase() !== context.repository.toLowerCase()
  ) {
    return url.href;
  }

  // READMEs sometimes hard-code `.../main/...` raw URLs. Pin the ref segment
  // to the commit snapshot so the catalogue never mixes revisions.
  const [owner, repository, , ...rest] = segments;
  url.pathname = `/${owner ?? context.owner}/${repository ?? context.repository}/${encodeURIComponent(context.ref)}/${rest.join("/")}`;
  return url.href;
}

function resolveAssetUrl(rawSrc: string, context: ReadmeContext): string | null {
  const trimmed = rawSrc.trim().replace(/^<|>$/g, "");
  if (trimmed.length === 0 || trimmed.startsWith("data:")) return null;

  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const absolute = new URL(trimmed);
      if (absolute.protocol !== "https:" && absolute.protocol !== "http:") return null;
      return pinRepositoryRawUrl(absolute, context);
    }

    if (trimmed.startsWith("//")) {
      const protocolRelative = new URL(`https:${trimmed}`);
      return protocolRelative.href;
    }

    const rawBase = context.rawBaseUrl.replace(/\/+$/, "");
    const encodedDirectory = dirnamePosix(context.readmePath)
      .split("/")
      .filter((segment) => segment.length > 0)
      .map((segment) => encodeURIComponent(segment))
      .join("/");
    const baseDirectory = `${rawBase}/${encodeURIComponent(context.owner)}/${encodeURIComponent(context.repository)}/${encodeURIComponent(context.ref)}/${encodedDirectory ? `${encodedDirectory}/` : ""}`;
    const resolved = new URL(trimmed, baseDirectory);
    return resolved.protocol === "https:" || resolved.protocol === "http:" ? resolved.href : null;
  } catch {
    return null;
  }
}

function findImageCandidates(markdown: string): ImageCandidate[] {
  const candidates: ImageCandidate[] = [];

  const htmlImagePattern = /<img\b[^>]*>/gi;
  for (const match of markdown.matchAll(htmlImagePattern)) {
    const tag = match[0];
    const srcMatch = /\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i.exec(tag);
    const src = srcMatch?.[1] ?? srcMatch?.[2] ?? srcMatch?.[3] ?? "";
    const altMatch = /\balt\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(tag);
    const alt = altMatch?.[1] ?? altMatch?.[2] ?? altMatch?.[3] ?? "";
    if (src.length > 0) {
      candidates.push({ index: match.index ?? 0, src, alt });
    }
  }

  const markdownImagePattern = /!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+["'][^"']*["'])?\s*\)/g;
  for (const match of markdown.matchAll(markdownImagePattern)) {
    const alt = match[1] ?? "";
    const src = match[2] ?? "";
    if (src.length > 0) {
      candidates.push({ index: match.index ?? 0, src, alt });
    }
  }

  return candidates.sort((left, right) => left.index - right.index);
}

function isPlausibleLogo(candidate: ImageCandidate): boolean {
  if (BADGE_SOURCE_PATTERN.test(candidate.src) || BADGE_ALT_PATTERN.test(candidate.alt)) {
    return false;
  }
  return true;
}

function extractLogoUrl(markdown: string, context: ReadmeContext): string | null {
  const plausible = findImageCandidates(markdown).filter(isPlausibleLogo);
  if (plausible.length === 0) return null;

  const preferred =
    plausible.find(
      (candidate) => /logo|icon/i.test(candidate.src) || /logo|icon/i.test(candidate.alt),
    ) ?? plausible[0];

  return preferred ? resolveAssetUrl(preferred.src, context) : null;
}

function normalizeLinkLabel(label: string): string {
  const withoutImages = label.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1");
  return withoutImages
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function isDocumentationCandidateUrl(url: string): boolean {
  return /^https?:\/\//i.test(url) && !BADGE_SOURCE_PATTERN.test(url);
}

function extractDocumentationUrl(markdown: string): string | null {
  const linkPattern = /\[((?:[^[\]]|\[[^[\]]*\])+)\]\((https?:\/\/[^)\s]+)(?:\s+"[^"]*")?\)/g;
  for (const match of markdown.matchAll(linkPattern)) {
    const label = normalizeLinkLabel(match[1] ?? "");
    const url = match[2] ?? "";
    if (DOC_LABEL_PATTERN.test(label) && isDocumentationCandidateUrl(url)) {
      return url;
    }
  }

  const anchorPattern = /<a\b[^>]*\bhref\s*=\s*["'](https?:\/\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  for (const match of markdown.matchAll(anchorPattern)) {
    const label = normalizeLinkLabel((match[2] ?? "").replace(/<[^>]+>/g, " "));
    const url = match[1] ?? "";
    if (DOC_LABEL_PATTERN.test(label) && isDocumentationCandidateUrl(url)) {
      return url;
    }
  }

  return null;
}

function cleanInlineMarkdown(text: string): string {
  return decodeBasicEntities(
    text
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, " ")
      .replace(/<img\b[^>]*>/gi, " ")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/<[^>]+>/g, " ")
      .replace(/[*_`~]/g, "")
      .replace(/\\([\\`*_{}[\]()#+\-.!])/g, "$1"),
  )
    .replace(/\s+/g, " ")
    .trim();
}

function extractCandidateParagraphs(markdown: string): string[] {
  const paragraphs: string[] = [];
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  let buffer: string[] = [];
  let inCodeFence = false;

  const flush = (): void => {
    if (buffer.length === 0) return;
    const raw = buffer.join(" ");
    buffer = [];
    const cleaned = cleanInlineMarkdown(raw);
    if (cleaned.length >= 40 && !cleaned.includes(" · ")) {
      paragraphs.push(cleaned);
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (/^(```|~~~)/.test(trimmed)) {
      flush();
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;

    if (trimmed.length === 0 || /^---+$/.test(trimmed) || /^=+$/.test(trimmed)) {
      flush();
      continue;
    }
    if (
      trimmed.startsWith("#") ||
      trimmed.startsWith("|") ||
      trimmed.startsWith("<") ||
      trimmed.startsWith("[![") ||
      trimmed.startsWith("![") ||
      trimmed.startsWith(">")
    ) {
      flush();
      continue;
    }

    // Skip documentation navigation strips such as "Docs · Install · Features".
    if (trimmed.includes(" · ") && trimmed.includes("](")) {
      flush();
      continue;
    }

    const withoutListMarker = trimmed.replace(/^[-*+]\s+/, "").replace(/^\d+\.\s+/, "");
    buffer.push(withoutListMarker);
  }

  flush();
  return paragraphs;
}

function truncateAtWord(text: string, maximumLength: number): string {
  if (text.length <= maximumLength) return text;
  const slice = text.slice(0, maximumLength - 1);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > maximumLength * 0.6 ? slice.slice(0, lastSpace) : slice;
  return `${cut.trimEnd()}…`;
}

function extractExcerpt(markdown: string): string | null {
  const paragraphs = extractCandidateParagraphs(markdown);
  let excerpt = "";

  for (const paragraph of paragraphs) {
    if (excerpt.length === 0) {
      excerpt = paragraph;
    } else if (excerpt.length < 260) {
      excerpt = `${excerpt} ${paragraph}`;
    } else {
      break;
    }

    if (excerpt.length >= 380) break;
  }

  return excerpt.length > 0 ? truncateAtWord(excerpt, MAX_EXCERPT_LENGTH) : null;
}

/**
 * Extracts supplementary metadata from a repository README.
 *
 * @param markdown Raw README Markdown fetched at a pinned commit.
 * @param context Repository coordinates used to resolve relative assets.
 */
export function extractReadmeMetadata(markdown: string, context: ReadmeContext): ReadmeMetadata {
  return {
    excerpt: extractExcerpt(markdown),
    documentationUrl: extractDocumentationUrl(markdown),
    logoUrl: extractLogoUrl(markdown, context),
  };
}
