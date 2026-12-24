AIO Code Intelligence is the authoritative coding interface in AIO-MCP. Language and framework plugins extend it through the public SDK instead of shipping their own tokenisers, parsers or edit engines.

## What the plugin provides

The core package (`aio.code-intelligence`) contributes seven capabilities in the current catalogue:

- `codeintelligence.file.tokens` — tokenise a project file into lexical tokens with offsets and ranges.
- `codeintelligence.symbol.search` — find declarations (functions, classes, methods, interfaces, types and more) by name, kind or path.
- `codeintelligence.symbol.read` — read the full source of one symbol.
- `codeintelligence.symbol.context` — inspect a symbol's declaration, enclosing scopes, siblings and references.
- `codeintelligence.code.edit` — perform targeted edits through AST symbols rather than raw text replacement.
- `codeintelligence.plugin.authoring` and `codeintelligence.framework.knowledge` — authoring and framework knowledge contributions.

It also contributes the `codeintelligence-plugin-authoring` and `codeintelligence-framework-authoring` skills and two task categories.

## Why it is the coding authority

Code Intelligence identifies the project's languages, frameworks, build systems and test layout, then exposes structured source operations to the model. The division of labour is explicit: Code Intelligence owns language and framework semantics, diagnostics, symbol navigation and edits; AIO-MCP coordinates the lifecycle and other plugins contribute domain capabilities.

When a language module is installed, Code Intelligence detects the relevant file extensions and loads the module's syntax rules, grammar, handlers and skills on demand. Edits and symbol queries use the same engine across languages.

## Extending it with language plugins

A language plugin references the Code Intelligence SDK and contributes one or more of the following:

- **Syntax contributor** — keywords, primitive types, string/comment scanning rules.
- **Grammar contributor** — declarative grammar combinators producing AST nodes with semantic types.
- **File extension handler** — file extensions the module supports.
- **Framework contributor** — framework detection, knowledge, skills and component-creation capabilities.
- **Diagnostics provider** — structured build or static-analysis output.
- **Project inspection** — language-specific project metadata and conventions.

The SDK's rule is strict: language plugins do not introduce custom tokenisers, parsers or edit engines. They register declarative contributions that plug into the existing Code Intelligence engine.

## Available language modules

| Plugin                             | Repository                            | Focus                                                                 |
| ---------------------------------- | ------------------------------------- | --------------------------------------------------------------------- |
| `aio.code-intelligence.typescript` | `aio-mcp/codeintelligence-typescript` | TypeScript/JavaScript syntax, JSX/TSX, React and other web frameworks |
| `aio.code-intelligence.csharp`     | `aio-mcp/codeintelligence-csharp`     | C# syntax, symbols, build diagnostics and engineering skills          |
| `aio.code-intelligence.python`     | `aio-mcp/codeintelligence-python`     | Python syntax, symbols, diagnostics and engineering skills            |
| `aio.code-intelligence.rust`       | `aio-mcp/codeintelligence-rust`       | Rust syntax, symbols, Cargo inspection and diagnostics                |

All four declare a required dependency on `aio.code-intelligence`. Use the [plugin catalogue](/plugins?q=code-intelligence) to compare their exact capabilities, skills and permissions.

## Permissions

Code Intelligence declares `FileSystemRead` and `FileSystemWrite`. Language modules add `ProcessExecution` where they invoke compilers, type checkers or build tools for diagnostics.

## Authoritative links

- [Code Intelligence documentation](https://aio-mcp.github.io/code-intelligence/)
- [Adding language support](https://aio-mcp.github.io/code-intelligence/language-support/)
- [Source repository](https://github.com/aio-mcp/code-intelligence)
