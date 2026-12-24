AIO VCS Intelligence gives an AIO-MCP model deterministic version-control capabilities, opinionated engineering skills and reusable procedures. It wraps Git operations and platform APIs with structured inspection and verification rather than exposing raw shell commands to the model.

## One repository, three plugins

The `aio-mcp/vcs-intelligence` repository builds three composable plugins:

| Plugin                        | Location            | Purpose                                                                            |
| ----------------------------- | ------------------- | ---------------------------------------------------------------------------------- |
| `aio.vcs-intelligence`        | root                | Core Git capabilities, procedures, skills and repository context provider.         |
| `aio.vcs-intelligence.github` | `extensions/github` | GitHub repositories, pull requests, Actions, Pages, issues, releases and security. |
| `aio.vcs-intelligence.gitlab` | `extensions/gitlab` | GitLab projects, merge requests, CI/CD, issues, releases and security.             |

The extensions declare a required dependency on the core plugin and compose its capabilities (for example `vcs.repository.inspect`, `vcs.status.inspect` and `vcs.remote.manage`) instead of duplicating repository handling. A new provider is added as another `extensions/<provider>` plugin with its own manifest.

## Core plugin — `aio.vcs-intelligence`

Current manifest contributions:

- **17 capabilities**, including `vcs.repository.inspect`, `vcs.status.inspect`, `vcs.branch.manage`, `vcs.diff.inspect`, `vcs.changes.review`, `vcs.commit.validate`, `vcs.commit.create`, `vcs.remote.manage`, `vcs.sync`, `vcs.integrate`, `vcs.conflicts.inspect`, `vcs.conflicts.resolve`, `vcs.history.inspect`, `vcs.tag.manage`, `vcs.stash.manage`, `vcs.ignore.manage` and `vcs.workflow.start-feature`.
- **28 skills**, including engineering fundamentals, branching, atomic commits, commit messages, reviewing changes, pull requests, merge versus rebase, conflict resolution, release management, repository hygiene and workflow procedures.
- **One context provider:** `vcs.repository.context`, which contributes repository facts to shared project context.
- **Optional dependency:** `aio.code-intelligence` (used for code-aware review analysis when installed).
- **Permissions:** `FileSystemRead`, `FileSystemWrite`, `GitRead`, `GitWrite`, `NetworkAccess`, `ProcessExecution`.

## GitHub extension — `aio.vcs-intelligence.github`

- **15 capabilities** across authentication status, repository inspection and administration, branch protection, collaborators, webhooks, pull requests, GitHub Actions, GitHub Pages, issues, releases and security inspection.
- **9 skills**, including `vcs-github-repositories`, `vcs-github-pull-requests`, `vcs-github-actions`, `vcs-github-pages`, `vcs-github-issues-releases-security` and supporting procedures.
- **Dependencies:** `aio.vcs-intelligence` (required), `aio.code-intelligence` (optional).
- **Permissions:** `FileSystemRead`, `GitRead`, `GitWrite`, `NetworkAccess`, `ProcessExecution`.

Typical operations include inspecting Pages configuration, dispatching a `workflow_dispatch` workflow, inspecting a failed run with bounded logs, and creating or reviewing pull requests. Mutating actions enforce confirmation and verification where required.

## GitLab extension — `aio.vcs-intelligence.gitlab`

- **13 capabilities** for authentication status, projects, protected branches, members, mirroring, merge requests, pipelines and CI/CD lint, issues, releases and security.
- **9 skills**, including `vcs-gitlab-projects`, `vcs-gitlab-merge-requests`, `vcs-gitlab-ci-cd` and `vcs-gitlab-issues-releases`.
- **Dependencies and permissions:** same shape as the GitHub extension.

## Installing the plugins

Each plugin in the repository has its own install command with a `#subdirectory` fragment for the extensions:

```bash
aio-mcp install github:aio-mcp/vcs-intelligence@<commit> --grant --trust
aio-mcp install github:aio-mcp/vcs-intelligence@<commit>#extensions/github --grant --trust
aio-mcp install github:aio-mcp/vcs-intelligence@<commit>#extensions/gitlab --grant --trust
```

Use the [catalogue](/plugins?q=vcs-intelligence) for the exact pinned commands and to compare declared skills and capabilities.

## How it fits with Code Intelligence

VCS Intelligence provides change context and history — status, diffs, branch scope, review findings and verification — while Code Intelligence provides language understanding: symbols, references, diagnostics and targeted edits. Code review works best when both are installed.

## Authoritative links

- [Source repository](https://github.com/aio-mcp/vcs-intelligence)
- [GitHub plugin page](/plugins/vcs-intelligence.github)
- [GitLab plugin page](/plugins/vcs-intelligence.gitlab)
