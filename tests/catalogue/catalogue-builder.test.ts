import { describe, expect, it } from "vitest";
import { buildCatalogue } from "../../scripts/catalogue/catalogue-builder";
import { loadConfig } from "../../scripts/catalogue/config";
import type {
  GitHubCommitSummary,
  GitHubRepositorySummary,
  GitHubTree,
  RepositorySource,
} from "../../scripts/catalogue/types";

const config = loadConfig({}, "/tmp/aio-mcp-website-test");
const FIXED_NOW = () => new Date("2026-01-20T12:00:00.000Z");

function repo(
  name: string,
  overrides: Partial<GitHubRepositorySummary> = {},
): GitHubRepositorySummary {
  return {
    name,
    fullName: `aio-mcp/${name}`,
    htmlUrl: `https://github.com/aio-mcp/${name}`,
    defaultBranch: "main",
    description: null,
    updatedAt: "2026-01-15T10:00:00Z",
    pushedAt: "2026-01-16T12:30:00Z",
    topics: ["mcp", "plugin"],
    license: null,
    homepage: null,
    archived: false,
    fork: false,
    ownerLogin: "aio-mcp",
    ...overrides,
  };
}

function manifestJson(overrides: Record<string, unknown>): string {
  return JSON.stringify({
    id: "aio.example",
    name: "AIO Example",
    version: "1.0.0",
    description: "Example plugin description.",
    publisher: "aio-plugins",
    sdkVersion: "1.0.0",
    entryAssembly: "Example.dll",
    entryType: "Example.Plugin",
    permissions: [],
    contributions: {
      categories: ["software.example"],
      capabilities: ["example.run"],
      skills: ["example-skill"],
    },
    ...overrides,
  });
}

interface FakeRepository {
  readonly summary: GitHubRepositorySummary;
  readonly commitSha?: string;
  readonly tree?: GitHubTree;
  readonly files?: Readonly<Record<string, string | null>>;
  readonly failTree?: string;
}

class FakeSource implements RepositorySource {
  private readonly repositories: readonly FakeRepository[];

  constructor(repositories: readonly FakeRepository[]) {
    this.repositories = repositories;
  }

  async listOrganizationRepositories(): Promise<GitHubRepositorySummary[]> {
    return this.repositories.map((entry) => entry.summary);
  }

  async getCommit(owner: string, repository: string): Promise<GitHubCommitSummary> {
    const entry = this.find(owner, repository);
    return {
      sha: entry.commitSha ?? "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      treeSha: `tree-${repository}`,
      committedAt: "2026-01-16T12:30:00Z",
    };
  }

  async getTree(owner: string, repository: string): Promise<GitHubTree> {
    const entry = this.find(owner, repository);
    if (entry.failTree) throw new Error(entry.failTree);
    return entry.tree ?? { entries: [], truncated: false };
  }

  async getRawFile(
    owner: string,
    repository: string,
    _ref: string,
    filePath: string,
  ): Promise<string | null> {
    const entry = this.find(owner, repository);
    return entry.files?.[filePath] ?? null;
  }

  private find(owner: string, repository: string): FakeRepository {
    const entry = this.repositories.find(
      (candidate) =>
        candidate.summary.ownerLogin === owner && candidate.summary.name === repository,
    );
    if (!entry) throw new Error(`Unknown fake repository ${owner}/${repository}`);
    return entry;
  }
}

const VCS_SHA = "1111111111111111111111111111111111111111";
const EXPERIENCE_SHA = "2222222222222222222222222222222222222222";

const VCS_REPOSITORY: FakeRepository = {
  summary: repo("vcs-intelligence", {
    topics: ["vcs", "git", "mcp"],
    pushedAt: "2026-01-18T08:00:00Z",
  }),
  commitSha: VCS_SHA,
  tree: {
    truncated: false,
    entries: [
      { path: "README.md", type: "blob", sha: "r1" },
      { path: "aio.plugin.json", type: "blob", sha: "m1" },
      { path: "extensions/github/aio.plugin.json", type: "blob", sha: "m2" },
      { path: "tests/fixtures/aio.plugin.json", type: "blob", sha: "m3" },
      { path: "docs/assets/images/logo.svg", type: "blob", sha: "l1" },
    ],
  },
  files: {
    "README.md":
      "AIO VCS Intelligence provides deterministic version-control workflows for AI agents and engineering teams using AIO MCP.\n\n[Documentation](https://aio-mcp.github.io/vcs-intelligence/)",
    "docs/assets/images/logo.svg": "<svg></svg>",
    "aio.plugin.json": manifestJson({
      id: "aio.vcs-intelligence",
      name: "AIO VCS Intelligence",
      description: "Deterministic version control for AIO-MCP.",
      permissions: ["GitRead", "FileSystemRead"],
      contributions: {
        categories: ["software.version-control"],
        capabilities: ["vcs.status.inspect", "vcs.repository.inspect"],
        skills: ["vcs-engineering", "vcs-review-changes"],
        contextProviders: ["vcs.repository.context"],
      },
    }),
    "extensions/github/aio.plugin.json": manifestJson({
      id: "aio.vcs-intelligence.github",
      name: "AIO VCS Intelligence — GitHub",
      description: "GitHub extension for VCS Intelligence.",
      dependencies: [
        { id: "aio.vcs-intelligence", version: ">=1.0.0", optional: false },
        { id: "aio.code-intelligence", version: ">=1.3.0", optional: true },
      ],
      permissions: ["GitRead", "NetworkAccess"],
      contributions: {
        categories: ["software.version-control.github"],
        capabilities: ["vcs.github.actions.inspect"],
        skills: ["vcs-github-actions"],
      },
    }),
    "tests/fixtures/aio.plugin.json": manifestJson({ id: "aio.fixture.ignored" }),
  },
};

const EXPERIENCE_REPOSITORY: FakeRepository = {
  summary: repo("experience-intelligence", {
    topics: ["design", "skills"],
    pushedAt: "2026-01-17T09:15:00Z",
    homepage: "https://aio-mcp.github.io/experience-intelligence/",
  }),
  commitSha: EXPERIENCE_SHA,
  tree: {
    truncated: false,
    entries: [
      { path: "README.md", type: "blob", sha: "r2" },
      { path: "aio.plugin.json", type: "blob", sha: "m4" },
      { path: "docs/logo.svg", type: "blob", sha: "l2" },
    ],
  },
  files: {
    "README.md":
      '<img src="docs/logo.svg" alt="AIO Experience Intelligence logo" />\n\nExperience Intelligence provides design knowledge and practical guidance for LLM-driven interface work across platforms.',
    "docs/logo.svg": "<svg></svg>",
    "aio.plugin.json": manifestJson({
      id: "aio.experience-intelligence",
      name: "AIO Experience Intelligence",
      description: "Design knowledge and practical guidance for LLM-driven design work.",
      contributions: {
        categories: ["design", "design.web"],
        skills: ["design-foundations", "accessibility"],
      },
    }),
  },
};

const UNRELATED_REPOSITORY: FakeRepository = {
  summary: repo("unrelated"),
  tree: {
    truncated: false,
    entries: [{ path: "README.md", type: "blob", sha: "r3" }],
  },
  files: { "README.md": "Not a plugin." },
};

const CORE_REPOSITORY: FakeRepository = {
  summary: repo("core"),
};

describe("buildCatalogue", () => {
  it("discovers plugins from root and nested manifests, excludes non-plugins and builds deterministic output", async () => {
    const source = new FakeSource([
      UNRELATED_REPOSITORY,
      VCS_REPOSITORY,
      CORE_REPOSITORY,
      EXPERIENCE_REPOSITORY,
    ]);
    const result = await buildCatalogue({ config, source, now: FIXED_NOW });

    expect(result.publishable).toBe(true);
    expect(result.report.status).toBe("success");
    expect(result.report.errors).toEqual([]);
    expect(result.report.warnings).toEqual([]);
    expect(result.report.summary).toMatchObject({
      repositoriesDiscovered: 4,
      repositoriesProcessed: 3,
      repositoriesWithPlugins: 2,
      repositoriesExcluded: 2,
      repositoriesWithInvalidManifests: 0,
      repositoriesUnavailable: 0,
      validPlugins: 3,
      invalidManifests: 0,
      errors: 0,
      warnings: 0,
    });

    expect(result.report.exclusions.map((exclusion) => exclusion.repository)).toEqual([
      "aio-mcp/core",
      "aio-mcp/unrelated",
    ]);
    expect(result.report.exclusions.map((exclusion) => exclusion.reason)).toEqual([
      "excluded-by-configuration",
      "no-plugin-manifest",
    ]);
    expect(result.report.repositories.map((entry) => [entry.name, entry.status])).toEqual([
      ["experience-intelligence", "plugins"],
      ["unrelated", "excluded"],
      ["vcs-intelligence", "plugins"],
    ]);

    const catalogue = result.catalogue;
    expect(catalogue.schemaVersion).toBe(1);
    expect(catalogue.generatedAt).toBe("2026-01-20T12:00:00.000Z");
    expect(catalogue.source).toEqual({
      organization: "aio-mcp",
      repositoryCount: 4,
      pluginCount: 3,
      excludedRepositories: ["aio-mcp/core", "aio-mcp/unrelated"],
    });
    expect(catalogue.plugins.map((plugin) => plugin.slug)).toEqual([
      "experience-intelligence",
      "vcs-intelligence",
      "vcs-intelligence.github",
    ]);

    const experience = catalogue.plugins[0];
    expect(experience?.docsUrl).toBe("https://aio-mcp.github.io/experience-intelligence/");
    expect(experience?.iconUrl).toBe(
      `https://raw.githubusercontent.com/aio-mcp/experience-intelligence/${EXPERIENCE_SHA}/docs/logo.svg`,
    );
    expect(experience?.installation.command).toBe(
      `aio-mcp install github:aio-mcp/experience-intelligence@${EXPERIENCE_SHA} --trust`,
    );
    expect(experience?.permissions).toEqual([]);

    const vcs = catalogue.plugins[1];
    expect(vcs?.iconUrl).toBe(
      `https://raw.githubusercontent.com/aio-mcp/vcs-intelligence/${VCS_SHA}/docs/assets/images/logo.svg`,
    );
    expect(vcs?.docsUrl).toBe("https://aio-mcp.github.io/vcs-intelligence/");
    expect(vcs?.tags).toEqual(["git", "mcp", "vcs"]);
    expect(vcs?.capabilities).toEqual(["vcs.repository.inspect", "vcs.status.inspect"]);
    expect(vcs?.permissions).toEqual(["FileSystemRead", "GitRead"]);
    expect(vcs?.contextProviders).toEqual(["vcs.repository.context"]);

    const github = catalogue.plugins[2];
    expect(github?.repository.subdirectory).toBe("extensions/github");
    expect(github?.installation.command).toBe(
      `aio-mcp install github:aio-mcp/vcs-intelligence@${VCS_SHA}#extensions/github --grant --trust`,
    );
    expect(github?.dependencies).toEqual([
      { id: "aio.code-intelligence", version: ">=1.3.0", optional: true },
      { id: "aio.vcs-intelligence", version: ">=1.0.0", optional: false },
    ]);

    const vcsReport = result.report.repositories.find((entry) => entry.name === "vcs-intelligence");
    expect(vcsReport?.manifests.map((manifest) => manifest.path)).toEqual([
      "aio.plugin.json",
      "extensions/github/aio.plugin.json",
    ]);
  });

  it("keeps processing other repositories when one manifest is invalid and blocks publication", async () => {
    const brokenJson = JSON.stringify({ id: "aio.broken", name: "", version: "one" });
    const broken: FakeRepository = {
      summary: repo("broken"),
      tree: {
        truncated: false,
        entries: [{ path: "aio.plugin.json", type: "blob", sha: "m5" }],
      },
      files: { "aio.plugin.json": brokenJson },
    };

    const result = await buildCatalogue({
      config,
      source: new FakeSource([EXPERIENCE_REPOSITORY, broken]),
      now: FIXED_NOW,
    });

    expect(result.publishable).toBe(false);
    expect(result.report.status).toBe("failed");
    expect(result.catalogue.plugins.map((plugin) => plugin.slug)).toEqual([
      "experience-intelligence",
    ]);
    expect(result.report.invalidManifests).toHaveLength(1);
    expect(result.report.invalidManifests[0]).toMatchObject({
      repository: "aio-mcp/broken",
      path: "aio.plugin.json",
    });
    expect(result.report.summary).toMatchObject({
      validPlugins: 1,
      invalidManifests: 1,
      repositoriesWithInvalidManifests: 1,
      repositoriesUnavailable: 0,
    });
    expect(result.report.errors.join("\n")).toContain("aio-mcp/broken");
    expect(result.report.errors.join("\n")).toContain("description: expected a non-empty string");
  });

  it("records repository retrieval failures without aborting the remaining repositories", async () => {
    const unavailable: FakeRepository = {
      summary: repo("unavailable"),
      failTree: "GitHub API unavailable",
    };
    const result = await buildCatalogue({
      config,
      source: new FakeSource([unavailable, EXPERIENCE_REPOSITORY]),
      now: FIXED_NOW,
    });

    expect(result.publishable).toBe(false);
    expect(result.report.retrievalFailures).toEqual([
      {
        repository: "aio-mcp/unavailable",
        path: null,
        error: "GitHub API unavailable",
      },
    ]);
    expect(result.report.repositories.find((entry) => entry.name === "unavailable")?.status).toBe(
      "unavailable",
    );
    expect(result.catalogue.plugins).toHaveLength(1);
    expect(result.report.summary).toMatchObject({
      repositoriesUnavailable: 1,
      validPlugins: 1,
    });
  });
});
