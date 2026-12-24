AIO-MCP can install a plugin from a packaged payload on NuGet, from GitHub or Git, or from a local build directory. This guide focuses on the conventions this catalogue's install commands follow.

## GitHub install syntax

```bash
aio-mcp install github:<owner>/<repo>[@ref] [#subdirectory] [--grant] [--trust]
```

The generated commands in the [plugin catalogue](/plugins) use:

- `github:aio-mcp/<repo>` — the official organisation and repository.
- `@<commit-sha>` — an immutable commit, so repeated installs use the same source snapshot.
- `#<subdirectory>` — present only when the manifest is not at the repository root.
- `--grant` — present only when the manifest declares permissions.
- `--trust` — present only when the plugin contributes skills.

For example, the GitHub extension lives under `extensions/github` in the VCS Intelligence repository:

```bash
aio-mcp install github:aio-mcp/vcs-intelligence@<commit>#extensions/github --grant --trust
```

Tags such as `@v1.0.0` and branch names such as `@main` are also accepted, but a tag or commit SHA keeps shared setups reproducible. Installing the same identifier again replaces the previous version.

## NuGet packages

```bash
aio-mcp install nuget:<package-id>[@version] [--grant] [--trust]
```

A NuGet package must contain `aio.plugin.json` and the compiled entry assembly in the layout expected by the plugin loader. Package dependencies are resolved and copied into the installed plugin payload automatically. For example, Code Intelligence is published as `AioMcp.Plugins.CodeIntelligence` and its TypeScript module as `AioMcp.Plugins.CodeIntelligence.TypeScript`.

## Local build output

```bash
dotnet build -c Release
aio-mcp install ./bin/Release/net10.0 --grant --trust
```

A manifest file path also works directly: `aio-mcp install ./bin/Release/net10.0/aio.plugin.json --grant --trust`. The install directory must contain exactly one `*.plugin.json` manifest and its entry assembly. Host-shared assemblies such as `AIO.Sdk.dll` and `AIO.Core.dll` are excluded from the copied payload because the host supplies them.

## What gets copied

The installer places the manifest and compiled payload in:

```text
~/.aiomcp/extensions/{plugin-id}/{version}/
```

Plugin-owned persistent data lives separately under `~/.aiomcp/plugins/{plugin-id}/`. This keeps package updates independent from plugin state.

## Publishing checklist

1. Build for `net10.0` and verify the manifest sits next to the entry assembly.
2. Pin the package version in `aio.plugin.json`; bump it for every published change.
3. Run plugin tests and a development-mode smoke test.
4. Publish a NuGet package or push a tag/commit to a public repository.
5. Add the plugin to the `aio-mcp` organisation. The website catalogue job discovers it automatically from its manifest — no website edit is needed.
6. Trigger the catalogue refresh workflow and confirm the generated plugin page and install command.

## After installation

Restart the MCP client or reconnect the server. Verify the plugin by identifier, check reported permissions and trust state, and inspect skills with the host's discovery tools. To remove it, delete `~/.aiomcp/extensions/{plugin-id}` and remove any grant or trust entry from `~/.aiomcp/config.json`.

## Authoritative reference

[Installing AIO-MCP plugins](https://aio-mcp.github.io/core/plugins/install/)
