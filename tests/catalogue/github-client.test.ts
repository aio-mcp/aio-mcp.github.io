import { describe, expect, it, vi } from "vitest";
import { GitHubClient, GitHubRequestError } from "../../scripts/catalogue/github-client";

function repositoryPayload(name: string): Record<string, unknown> {
  return {
    name,
    full_name: `aio-mcp/${name}`,
    html_url: `https://github.com/aio-mcp/${name}`,
    default_branch: "main",
    description: `Description for ${name}`,
    updated_at: "2026-01-15T10:00:00Z",
    pushed_at: "2026-01-16T10:00:00Z",
    topics: ["mcp", "plugin"],
    license: null,
    homepage: null,
    archived: false,
    fork: false,
    owner: { login: "aio-mcp" },
  };
}

function createClient(
  fetchImpl: typeof fetch,
  overrides: Partial<ConstructorParameters<typeof GitHubClient>[0]> = {},
) {
  const sleep = vi.fn(async () => undefined);
  const client = new GitHubClient({
    apiBaseUrl: "https://api.github.test",
    rawBaseUrl: "https://raw.github.test",
    token: "test-token",
    requestTimeoutMs: 1000,
    maxAttempts: 3,
    retryBaseDelayMs: 10,
    maxRetryDelayMs: 100,
    perPage: 2,
    fetchImpl,
    sleep,
    ...overrides,
  });
  return { client, sleep };
}

describe("GitHubClient", () => {
  it("follows Link pagination, authenticates and sorts repositories by full name", async () => {
    const firstPage = [repositoryPayload("zeta"), repositoryPayload("alpha")];
    const secondPage = [repositoryPayload("middle")];
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(firstPage), {
          status: 200,
          headers: {
            link: '<https://api.github.test/orgs/aio-mcp/repos?per_page=2&page=2>; rel="next"',
          },
        }),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify(secondPage), { status: 200 }));
    const { client } = createClient(fetchMock);

    const repositories = await client.listOrganizationRepositories("aio-mcp");

    expect(repositories.map((repository) => repository.name)).toEqual(["alpha", "middle", "zeta"]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const firstCall = fetchMock.mock.calls[0];
    expect(String(firstCall?.[0])).toContain("/orgs/aio-mcp/repos?per_page=2&type=public");
    expect((firstCall?.[1]?.headers as Record<string, string>).Authorization).toBe(
      "Bearer test-token",
    );
  });

  it("retries transient 503 responses and then succeeds", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("unavailable", { status: 503 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify([repositoryPayload("alpha")]), { status: 200 }),
      );
    const { client, sleep } = createClient(fetchMock);

    const repositories = await client.listOrganizationRepositories("aio-mcp");

    expect(repositories).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(10);
  });

  it("fails fast with token guidance on primary rate limits", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response("rate limited", {
        status: 403,
        headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1893456000" },
      }),
    );
    const { client, sleep } = createClient(fetchMock);

    await expect(client.listOrganizationRepositories("aio-mcp")).rejects.toMatchObject({
      name: "GitHubRequestError",
      rateLimited: true,
      status: 403,
      message: expect.stringContaining("GITHUB_TOKEN"),
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });

  it("returns null for a missing raw file and URL-encodes path segments", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("404: Not Found", { status: 404 }));
    const { client } = createClient(fetchMock);

    const result = await client.getRawFile("aio-mcp", "alpha", "abc123", "docs/a file.md");

    expect(result).toBeNull();
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(String(url)).toBe("https://raw.github.test/aio-mcp/alpha/abc123/docs/a%20file.md");
    expect((init?.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it("wraps network failures with a typed request error", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("socket hang up"));
    const { client } = createClient(fetchMock, { maxAttempts: 2 });

    await expect(client.getCommit("aio-mcp", "alpha", "main")).rejects.toBeInstanceOf(
      GitHubRequestError,
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("expands truncated recursive trees with non-recursive traversal", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            truncated: true,
            tree: [{ path: "README.md", type: "blob", sha: "readme-sha" }],
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            truncated: false,
            tree: [
              { path: "modules", type: "tree", sha: "modules-sha" },
              { path: "aio.plugin.json", type: "blob", sha: "manifest-sha" },
            ],
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            truncated: false,
            tree: [{ path: "aio.plugin.json", type: "blob", sha: "nested-sha" }],
          }),
          { status: 200 },
        ),
      );
    const { client } = createClient(fetchMock);

    const tree = await client.getTree("aio-mcp", "alpha", "root-tree-sha");

    expect(tree.truncated).toBe(false);
    expect(tree.entries.map((entry) => entry.path)).toEqual([
      "aio.plugin.json",
      "modules/aio.plugin.json",
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
