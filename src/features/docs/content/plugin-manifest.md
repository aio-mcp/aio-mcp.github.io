Every AIO-MCP plugin ships an `aio.plugin.json` manifest next to its compiled entry assembly. The manifest is authoritative: the host uses it to install, load, describe and govern the plugin.

## Required fields

```json
{
  "id": "aio.example.tools",
  "name": "AIO Example Tools",
  "version": "1.0.0",
  "description": "Short, accurate description of what the plugin contributes.",
  "publisher": "aio-plugins",
  "sdkVersion": "1.0.0",
  "entryAssembly": "AioMcp.Plugins.ExampleTools.dll",
  "entryType": "AioMcp.Plugins.ExampleTools.ExampleToolsPlugin",
  "permissions": ["FileSystemRead"],
  "contributions": {
    "categories": ["software.example-engineering"],
    "capabilities": ["example.project.inspect"],
    "skills": ["example-engineering"]
  }
}
```

- `id` — lower-case dotted identifier. Official plugins use the `aio.` namespace.
- `name`, `description`, `version` — display name, authoritative description and semantic version.
- `publisher` — package publisher identifier, normally `aio-plugins`.
- `sdkVersion` — SDK contract version the plugin targets.
- `entryAssembly`, `entryType` — assembly filename and fully qualified plugin entry type.
- `contributions` — categories, capabilities, skills and optional extension points.

## Optional fields

### Dependencies

```json
"dependencies": [
  { "id": "aio.code-intelligence", "version": ">=1.3.1", "optional": false }
]
```

Dependencies let a plugin compose capabilities from another plugin. `optional: true` means the plugin still works when the dependency is absent. This catalogue uses the dependency list to link related plugin pages.

### Permissions

`permissions` is an array of permission identifiers such as `FileSystemRead`, `FileSystemWrite`, `GitRead`, `GitWrite`, `NetworkAccess` or `ProcessExecution`. A knowledge-only plugin can declare an empty array.

### Contribution arrays

Inside `contributions`, every field is optional and contains strings:

| Field                       | Meaning                                              |
| --------------------------- | ---------------------------------------------------- |
| `categories`                | Task-discovery categories the plugin contributes to. |
| `capabilities`              | Executable capability identifiers.                   |
| `skills`                    | On-demand skill identifiers.                         |
| `tools`                     | MCP tools contributed directly.                      |
| `fileTypes`, `fileHandlers` | File parsing or handling contributions.              |
| `enrichers`                 | Capabilities that enrich results from other plugins. |
| `contextProviders`          | Shared project-context providers.                    |
| `resources`                 | MCP resources exposed by the plugin.                 |

## Subdirectories and multi-plugin repositories

A repository may contain several plugins. Each has its own manifest in its own directory; for example, `vcs-intelligence` contains the core manifest at the root plus `extensions/github/aio.plugin.json` and `extensions/gitlab/aio.plugin.json`.

The installer selects the right plugin with a fragment:

```bash
aio-mcp install github:aio-mcp/vcs-intelligence@<commit>#extensions/github --grant --trust
```

The catalogue generator discovers nested manifests from repository tree metadata and derives this fragment automatically.

## Validation rules used by this site

The catalogue generator checks required strings, plugin identifier format, semantic versions, dependency shapes, string arrays and valid contribution fields. A repository with an invalid manifest is reported as a diagnostic, and the catalogue is not replaced until the issue is fixed. Unknown contribution fields are preserved as warnings rather than silently guessed.

For the authoring walkthrough and recipes, see the [AIO-MCP plugins guide](https://aio-mcp.github.io/core/plugins/).
