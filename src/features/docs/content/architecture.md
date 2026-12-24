AIO-MCP turns an MCP server into a governed plugin runtime. Instead of exposing every operation up front, it lets a model discover the right capability progressively and execute it deterministically.

## Progressive discovery

Models see compact task categories and capability summaries first. When a step needs precise input, the model requests the full schema for one capability or searches by tag, category or file type. This keeps context small and makes large plugin sets practical.

The host records which capabilities are in scope for a task. Tool and capability descriptions carry the workflow guidance a model needs without embedding every detail in the system prompt.

## Deterministic execution

Parsing, diffing, hashing, analysing and editing run in specialised engines behind capabilities. The model decides **what** should happen and supplies structured arguments; deterministic code decides **how** it happens. Language plugins, for example, register syntax and grammar rules with Code Intelligence instead of shipping separate parsers.

## Composition and enrichment

A capability can invoke another capability and pass intermediate results. Plugins can also enrich results they did not produce; enrichments carry provenance so a consumer can tell which plugin contributed which finding.

Shared events flow through the plugin context, allowing plugins to publish and subscribe without hard dependencies. Project context — languages, dependencies, tests and conventions — is shared across capabilities instead of recomputed by each plugin.

## Permissions and policy

Capabilities declare the access they need. Policy decides whether that access is granted globally or for a project. A plugin manifest summarises the permissions the package may require; installing with `--grant` grants exactly that declared set. Read [Permissions & safety](/docs/permissions) for the practical review workflow.

## Code Intelligence is the coding authority

The platform separates coordination from coding:

- **AIO-MCP** coordinates the lifecycle, discovery, skills and execution.
- **Code Intelligence** identifies the project stack, understands source structure, produces diagnostics and performs targeted edits.
- **Skills** provide specialist guidance loaded only when relevant.
- **The model** reasons about intent, chooses tools and composes the work.

This boundary is why language modules exist as separate plugins: they extend Code Intelligence through its SDK while keeping tokenisation, parsing and editing in one authoritative engine.

## Workflow stages and skills

AIO-MCP supports staged workflows (research, plan, implement, validate, deliver) with explicit check-ins. Skills are focused Markdown instructions discovered through search and loaded on demand. They are not executable tools; they shape how a model approaches a task and can be trusted or treated as untrusted content by policy.

## Further reading

- [AIO-MCP core concepts](https://aio-mcp.github.io/core/)
- [Building plugins](https://aio-mcp.github.io/core/plugins/)
- [Plugin installation details](https://aio-mcp.github.io/core/plugins/install/)
