AIO-MCP is a .NET global tool. Plugins target `net10.0` and are loaded into the host process, so install the CLI first and add plugins deliberately.

## Install the CLI

```bash
dotnet tool install --global AIO.Core
```

Confirm the command is available:

```bash
aio-mcp --version
```

For project-local tool manifests, install `AIO.Core` as a local tool instead. The authoritative setup guide covers supported MCP clients including opencode, Claude Code, Claude Desktop, Codex CLI, Cursor and VS Code at [aio-mcp.github.io/core/install](https://aio-mcp.github.io/core/install/).

## Install plugins

Plugins can be installed from GitHub, a Git URL, NuGet or a local build output directory.

```bash
# GitHub shorthand with a pinned ref and subdirectory
aio-mcp install github:aio-mcp/vcs-intelligence@<commit>#extensions/github --grant --trust

# NuGet package
aio-mcp install nuget:<package-id>@<version> --grant --trust

# Local build output
aio-mcp install ./bin/Release/net10.0 --grant --trust
```

Every plugin page in this catalogue provides the exact GitHub command derived from the repository, manifest path and commit SHA. Prefer pinned tags or commits for reproducible setups.

## What the flags mean

- `--grant` grants every permission declared in the plugin manifest. Without it, only permissions already allowed by the global or project policy are available.
- `--trust` marks the plugin and its skills as trusted. Without it, skill instructions are returned with an untrusted-content warning.

Only install and trust plugins you have reviewed. Plugins run in-process with the host and can exercise every permission granted to them.

## What installation does

1. Reads and validates `aio.plugin.json` and the entry assembly referenced by the manifest.
2. Copies the payload into `~/.aiomcp/extensions/{plugin-id}/{version}/`.
3. Optionally updates permission grants and the trusted-plugin list.
4. Records the installed plugin for discovery on the next start.

Installing the same plugin identifier again replaces the previous version.

## Verify and troubleshoot

Restart the MCP client or reconnect the server, then ask it to inspect the installed plugin by identifier (for example `aio.code-intelligence`). A successful install reports the plugin id, install location, declared permissions and trust state.

If a plugin is not visible, check the manifest filename and entry assembly, confirm the installation directory contains exactly one `*.plugin.json` manifest, and inspect the host diagnostics. For a local checkout, development mode (`aio-mcp --dev ...`) loads a plugin without copying it into the extensions directory.

## Updating and removing plugins

Run the same install command with the new version, tag or commit to update. Remove a plugin by deleting `~/.aiomcp/extensions/{plugin-id}` and removing any permission grant or trust entry from `~/.aiomcp/config.json` if you no longer want it remembered.
