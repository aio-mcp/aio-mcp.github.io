/**
 * Hierarchical documentation navigation.
 *
 * This tree is maintained independently from the generated plugin catalogue:
 * adding a plugin to the catalogue does not alter docs navigation, and docs
 * guides link out to authoritative repositories where appropriate.
 */

/** One documentation page entry. */
export interface DocsNavItem {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
}

/** A collapsible group in the documentation tree. */
export interface DocsNavGroup {
  readonly id: string;
  readonly title: string;
  readonly items: readonly DocsNavItem[];
}

/** Resolved navigation context for the active docs page. */
export interface ResolvedDocLocation {
  readonly item: DocsNavItem;
  readonly group: DocsNavGroup;
  readonly previous: DocsNavItem | null;
  readonly next: DocsNavItem | null;
}

/** Ordered documentation groups and pages. */
export const DOCS_NAVIGATION: readonly DocsNavGroup[] = [
  {
    id: "start",
    title: "Start here",
    items: [
      {
        id: "overview",
        title: "Documentation overview",
        summary:
          "How AIO-MCP fits together, what the plugin ecosystem contributes and where to go next.",
      },
      {
        id: "install",
        title: "Install AIO-MCP",
        summary:
          "Install the CLI, add plugins from GitHub or NuGet, configure an MCP client and verify the runtime.",
      },
    ],
  },
  {
    id: "platform",
    title: "Platform",
    items: [
      {
        id: "architecture",
        title: "How AIO-MCP works",
        summary:
          "Progressive discovery, deterministic execution, capability composition, enrichment and events.",
      },
      {
        id: "permissions",
        title: "Permissions & safety",
        summary:
          "What plugins can request, how policy evaluates access and how to review trust before installing.",
      },
    ],
  },
  {
    id: "plugin-development",
    title: "SDK & plugin development",
    items: [
      {
        id: "plugin-manifest",
        title: "Plugin manifest",
        summary:
          "Every field in aio.plugin.json, from identity and entry assembly to dependencies and contributions.",
      },
      {
        id: "build-and-test",
        title: "Build & test a plugin",
        summary:
          "Scaffold a plugin with the SDK, build it locally, test in development mode and run checks.",
      },
      {
        id: "publish-and-install",
        title: "Publish & install",
        summary:
          "Package conventions, GitHub and NuGet install sources, pinned refs, subdirectories and verification.",
      },
    ],
  },
  {
    id: "specialists",
    title: "Specialist plugins",
    items: [
      {
        id: "code-intelligence",
        title: "Code Intelligence",
        summary:
          "The authoritative coding interface: tokenisation, grammar AST, symbols, references, edits and project inspection.",
      },
      {
        id: "language-modules",
        title: "Language modules",
        summary:
          "TypeScript/JavaScript, C#, Python and Rust modules that extend Code Intelligence with syntax, diagnostics and engineering skills.",
      },
      {
        id: "experience-intelligence",
        title: "Experience Intelligence",
        summary:
          "Design knowledge and guidance for UX, UI, accessibility, responsive behaviour, content and design validation.",
      },
      {
        id: "vcs-intelligence",
        title: "VCS Intelligence",
        summary:
          "Deterministic Git operations, review preparation, repository hygiene and composable GitHub and GitLab extensions.",
      },
    ],
  },
  {
    id: "operations",
    title: "Operations",
    items: [
      {
        id: "catalogue-automation",
        title: "Catalogue automation",
        summary:
          "How this website discovers plugins, generates its catalogue, validates routes and deploys to GitHub Pages.",
      },
    ],
  },
];

const FLAT_DOCS: readonly { readonly item: DocsNavItem; readonly group: DocsNavGroup }[] =
  DOCS_NAVIGATION.flatMap((group) => group.items.map((item) => ({ item, group })));

/**
 * Finds a docs entry and its previous/next neighbours in reading order.
 */
export function findDocLocation(docId: string): ResolvedDocLocation | null {
  const index = FLAT_DOCS.findIndex((entry) => entry.item.id === docId);
  if (index < 0) return null;
  const current = FLAT_DOCS[index];
  if (!current) return null;

  return {
    item: current.item,
    group: current.group,
    previous: index > 0 ? (FLAT_DOCS[index - 1]?.item ?? null) : null,
    next: index < FLAT_DOCS.length - 1 ? (FLAT_DOCS[index + 1]?.item ?? null) : null,
  };
}

/** Returns the first docs page id (used for redirects from `/docs`). */
export const DEFAULT_DOC_ID = FLAT_DOCS[0]?.item.id ?? "overview";
