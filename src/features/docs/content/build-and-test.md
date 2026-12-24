AIO-MCP includes built-in authoring knowledge and capabilities so a plugin can be scaffolded, tested and documented from inside an MCP-enabled editor.

## Prerequisites

- .NET 10 SDK
- The `aio-mcp` CLI installed as a global or local tool (`dotnet tool install --global AIO.Core`)
- An MCP client connected to AIO-MCP

## Scaffold with the built-in capability

The always-active `aio.core` plugin contributes:

- `aio.guide.explain` — explains platform concepts, capabilities, skills, packaging and workflow.
- `aio.plugin.create` — scaffolds an empty or sample plugin project with manifest, entry class and build files.
- `aio.plugin.test` — builds and smoke-tests a local plugin in development mode.

Load the related authoring skills (`aio-plugin-authoring`, `aio-plugin-capabilities`, `aio-plugin-extensions`, `aio-plugin-testing`, `aio-plugin-publishing`) when working on a plugin so the model has the full recipes.

## Manual project shape

A minimal plugin project references `AIO.Sdk` and builds a class library for `net10.0`:

```bash
dotnet new classlib -n AioMcp.Plugins.ExampleTools
cd AioMcp.Plugins.ExampleTools
dotnet add package AIO.Sdk
dotnet build -c Release
```

Add an `aio.plugin.json` manifest next to the build output, declare the entry type and implement the plugin class through the SDK. Language and framework plugins usually depend on the corresponding Code Intelligence SDK package instead of extending the host directly.

## Test in development mode

Development mode loads a plugin directly from its project directory or build output without copying it into `~/.aiomcp/extensions/`. Run these commands from the plugin project:

```bash
# List actions contributed by the development plugin
aio-mcp --dev list-actions

# Narrow by tag and request full input schemas
aio-mcp --dev list-actions --tag file.parse --full

# Inspect only capabilities
aio-mcp --dev list-capabilities --tag file.read

# Invoke a capability with JSON arguments
aio-mcp --dev call-action example.project.inspect '{"path":"."}'
```

Development mode behaves like an installed plugin for discovery and invocation, and takes precedence over an installed plugin with the same identifier. It is the fastest loop for manifest, entry-type and permission changes.

## Install a local build

To test the real installation path, install the build output directory directly:

```bash
dotnet build -c Release
aio-mcp install ./bin/Release/net10.0 --grant --trust
```

The installation directory must contain exactly one `*.plugin.json` manifest and the compiled assembly it references.

## Checks before publishing

- The manifest passes validation and all required fields are present.
- `id`, `version`, `entryAssembly` and `entryType` match the built payload.
- Capability schemas reject malformed arguments and return structured errors.
- Skills have clear trigger descriptions and concise instructions.
- Permission declarations are minimal and documented.
- Unit tests cover success, boundary and failure behaviour; a clean `dotnet build -c Release` succeeds.

## Authoritative references

- [Building AIO-MCP plugins](https://aio-mcp.github.io/core/plugins/)
- [Plugin recipes](https://aio-mcp.github.io/core/plugins/recipes/)
- [Installing plugins](https://aio-mcp.github.io/core/plugins/install/)
