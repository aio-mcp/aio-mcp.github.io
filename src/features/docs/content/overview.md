AIO-MCP is an all-in-one [Model Context Protocol](https://modelcontextprotocol.io/) platform. The `aio-mcp` CLI runs an MCP server over stdio, discovers capabilities contributed by plugins, helps models find the right operation through task categories and returns structured results that other plugins can enrich.

The ecosystem is deliberately split into small, composable packages. A language module does not re-implement parsing; it contributes syntax rules, grammar and skills to Code Intelligence. A vendor extension does not duplicate Git operations; it builds on VCS Intelligence. Experience Intelligence contributes no executable tools at all — it supplies the design knowledge a model needs before it writes an interface.

## The layers of the ecosystem

- **Core runtime and SDK** — `AIO.Core` provides the `aio-mcp` command, plugin loader, permission policy, capability registry, event bus and project context. `AIO.Sdk` is the contract plugin authors reference.
- **Code Intelligence** — the authoritative coding interface. It owns tokenisation, grammar ASTs, symbol discovery, targeted edits, diagnostics and project profiling.
- **Language modules** — TypeScript/JavaScript, C#, Python and Rust extend Code Intelligence through its public SDK.
- **Experience Intelligence** — a knowledge and skill package covering UX, UI, visual design, accessibility, responsive behaviour, motion, content and design validation.
- **VCS Intelligence** — deterministic Git capabilities plus composable GitHub and GitLab extensions, engineering skills and reusable procedures.

## What this site documents

This documentation tree is maintained independently from the generated plugin catalogue. It covers the core runtime, the plugin manifest contract, authoring and publishing workflows, and the specialist plugins in the organisation. Each guide links to the authoritative repository documentation where it exists:

- [AIO-MCP core documentation](https://aio-mcp.github.io/core/)
- [Code Intelligence documentation](https://aio-mcp.github.io/code-intelligence/)
- [TypeScript language module documentation](https://aio-mcp.github.io/codeintelligence-typescript/)

## How the catalogue relates to these guides

The [plugin catalogue](/plugins) is generated automatically from the `aio-mcp` GitHub organisation. Its data comes from manifests, repository metadata and README summaries; it never requires manual entries. Use the catalogue to inspect a plugin's declared capabilities, skills, dependencies and permissions, then return here for the operating model behind them.

## Where to go next

- New to the platform? Start with [Install AIO-MCP](/docs/install) and [How AIO-MCP works](/docs/architecture).
- Building a plugin? Read the [plugin manifest](/docs/plugin-manifest) and [build and test](/docs/build-and-test) guides.
- Evaluating trust? Review [permissions and safety](/docs/permissions) before granting access.
- Curious how plugins reach this site automatically? See [catalogue automation](/docs/catalogue-automation).
