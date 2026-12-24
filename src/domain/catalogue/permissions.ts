/**
 * Human-readable labels and explanations for AIO-MCP plugin permissions.
 * Unknown permissions remain visible with a conservative generic description.
 */

/** Display metadata for a single declared permission. */
export interface PermissionDescription {
  readonly label: string;
  readonly description: string;
  readonly sensitive: boolean;
}

const PERMISSION_DESCRIPTIONS: Readonly<Record<string, PermissionDescription>> = {
  FileSystemRead: {
    label: "Read files",
    description: "Reads project files and AIO-MCP data within granted locations.",
    sensitive: false,
  },
  FileSystemWrite: {
    label: "Write files",
    description: "Creates or modifies files where the host grants write access.",
    sensitive: true,
  },
  GitRead: {
    label: "Read Git state",
    description: "Inspects local Git repositories, branches, history and diffs.",
    sensitive: false,
  },
  GitWrite: {
    label: "Change Git state",
    description: "Performs Git operations such as branching, committing and syncing.",
    sensitive: true,
  },
  NetworkAccess: {
    label: "Network access",
    description: "Makes outbound network requests to external services.",
    sensitive: true,
  },
  ProcessExecution: {
    label: "Run processes",
    description: "Starts local processes such as compilers, tests and command-line tools.",
    sensitive: true,
  },
};

/**
 * Resolves a manifest permission string into display-friendly metadata.
 *
 * @param permission Permission identifier declared in the plugin manifest.
 */
export function describePermission(permission: string): PermissionDescription {
  const known = PERMISSION_DESCRIPTIONS[permission];
  if (known) return known;

  return {
    label: permission,
    description: "Declared by the plugin manifest. Review the source before granting this access.",
    sensitive: true,
  };
}
