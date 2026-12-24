Language modules are AIO-MCP plugins that teach [Code Intelligence](/docs/code-intelligence) about a language or framework. Each is a separate repository with its own manifest, diagnostics, skills and permissions, so teams can install only the language support they need.

## Shared contract

Every module declares a required dependency on `aio.code-intelligence`, implements its public SDK contracts and contributes, where available:

- syntax rules and a declarative grammar;
- file extension handlers for Code Intelligence;
- project inspection and structured diagnostics;
- an engineering playbook plus focused skills (testing, architecture, security, code quality, build and CI);
- framework knowledge and component-creation capabilities for web ecosystems.

Because parsing, symbols and edits remain inside Code Intelligence, installing two language modules never creates competing parsers or duplicate edit engines.

## TypeScript and JavaScript

- **Plugin id:** `aio.code-intelligence.typescript`
- **Repository:** `aio-mcp/codeintelligence-typescript`
- **Capabilities:** project inspection, structured diagnostics plus component-creation capabilities for React, Next.js, Vue, Nuxt, Angular, SolidJS, Svelte, Astro, Preact, Ember, Qwik, Remix and Lit.
- **Skills:** the full TypeScript engineering set plus framework standards such as `react-engineering`.
- **File support:** `.ts`, `.tsx`, `.mts`, `.cts`, `.jsx`, `.js`, `.mjs`, `.cjs` with JSX/TSX-aware grammar and framework detection.
- **Permissions:** `FileSystemRead`, `FileSystemWrite`, `ProcessExecution`.

The module loads framework skills just in time when a directory matches that framework, keeping the base prompt small.

## C#

- **Plugin id:** `aio.code-intelligence.csharp`
- **Repository:** `aio-mcp/codeintelligence-csharp`
- **Capabilities:** `codeintelligence.csharp.project.inspect`, `codeintelligence.csharp.diagnostics`.
- **Skills:** 22 C# engineering skills covering architecture, language and types, LINQ, async, dependency injection, testing, performance, memory, security and build.
- **Permissions:** `FileSystemRead`, `ProcessExecution`.

## Python

- **Plugin id:** `aio.code-intelligence.python`
- **Repository:** `aio-mcp/codeintelligence-python`
- **Capabilities:** `codeintelligence.python.project.inspect`, `codeintelligence.python.diagnostics`.
- **Skills:** 22 Python engineering skills covering architecture, types, async, concurrency, dependency management, testing, performance, security and build.
- **Permissions:** `FileSystemRead`, `ProcessExecution`.

## Rust

- **Plugin id:** `aio.code-intelligence.rust`
- **Repository:** `aio-mcp/codeintelligence-rust`
- **Capabilities:** `codeintelligence.rust.project.inspect`, `codeintelligence.rust.diagnostics`.
- **Skills:** 22 Rust engineering skills including Cargo project inspection, diagnostics, memory management, concurrency, async, security and technical debt.
- **Permissions:** `FileSystemRead`, `ProcessExecution`.

## Choosing a module

Install the Code Intelligence core first, then any language modules needed by the workspace. Each module's page in the [plugin catalogue](/plugins?q=code-intelligence) lists its exact capabilities, skills, dependencies and generated install command.

## Authoritative documentation

- [TypeScript module documentation](https://aio-mcp.github.io/codeintelligence-typescript/)
- [C# module documentation](https://aio-mcp.github.io/codeintelligence-csharp/)
- [Python module documentation](https://aio-mcp.github.io/codeintelligence-python/)
- [Rust module documentation](https://aio-mcp.github.io/codeintelligence-rust/)
- [Code Intelligence language support](https://aio-mcp.github.io/code-intelligence/language-support/)
