AIO-MCP runs plugins in-process with the host. Permissions are the boundary between what a plugin declares and what the runtime allows it to do.

## Declared permissions

Manifests list permissions required by their capabilities and context providers. Common permissions include:

| Permission         | What it allows                                                         |
| ------------------ | ---------------------------------------------------------------------- |
| `FileSystemRead`   | Read project files and AIO-MCP data in granted locations.              |
| `FileSystemWrite`  | Create or modify files where write access is granted.                  |
| `GitRead`          | Inspect local Git state, branches, history and diffs.                  |
| `GitWrite`         | Perform Git mutations such as branching, committing and syncing.       |
| `NetworkAccess`    | Make outbound network requests to external services.                   |
| `ProcessExecution` | Start local processes such as compilers, tests and command-line tools. |

A plugin with no permissions is still code loaded into the host process. Review what it contributes before installing it.

## Granting and trusting

During installation:

- `--grant` grants the plugin every permission declared in its manifest.
- Without `--grant`, only permissions already allowed by global or project policy are available; operations that need more fail with `permission_denied`.
- `--trust` marks the plugin and its skills as trusted. Without it, skill instructions are returned with an untrusted-content warning.

```bash
aio-mcp install github:aio-mcp/code-intelligence@<commit>#modules/AioPlugin/Source --grant --trust
```

## Reviewing a plugin before install

1. Open the plugin page and inspect the **Permissions** and **Dependencies** panels.
2. Follow the source link and read `aio.plugin.json` and the entry class.
3. Check the install command: it should point to the official `aio-mcp` repository, a pinned commit and the expected subdirectory.
4. Install with the narrowest grant that lets the plugin do its job. Leave out `--trust` until you have reviewed the skills.

## Least privilege in practice

- Prefer plugins that request only the permissions they need.
- Use project-level policy for experimental plugins instead of global grants.
- Treat outbound network access, process execution and Git mutations as sensitive.
- Review updated manifests after an upgrade; a new version may declare additional permissions.

## Trust and skills

Skills are instructions, not tools. A compromised or low-quality skill can still steer a model toward poor decisions, which is why trust is a separate decision from permission grants. AIO-MCP keeps the two flags independent so a plugin can be granted filesystem access without automatically making its skills trusted, or vice versa.

## Authoritative reference

The installation and permissions guide in the core repository is the source of truth: [Installing plugins](https://aio-mcp.github.io/core/plugins/install/).
