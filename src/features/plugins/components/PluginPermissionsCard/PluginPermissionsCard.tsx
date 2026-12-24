import { LockKeyhole, ShieldCheck } from "lucide-react";
import type { CataloguePlugin } from "@/domain/catalogue/contract";
import { describePermission } from "@/domain/catalogue/permissions";
import { PluginPanel } from "../PluginPanel";
import styles from "./PluginPermissionsCard.module.css";

/** Permission summary card used in the detail sidebar. */
export function PluginPermissionsCard({ plugin }: { readonly plugin: CataloguePlugin }) {
  return (
    <PluginPanel
      as="aside"
      title="Permissions"
      headingId="plugin-permissions-heading"
      icon={<ShieldCheck size={18} />}
      badge={`${plugin.permissions.length}`}
    >
      {plugin.permissions.length > 0 ? (
        <>
          <ul className={styles.permissionList}>
            {plugin.permissions.map((permission) => {
              const described = describePermission(permission);
              return (
                <li key={permission} className={styles.permissionItem}>
                  <span
                    className={`${styles.permissionIcon} ${described.sensitive ? styles.permissionIconSensitive : ""}`.trim()}
                    aria-hidden="true"
                  >
                    {described.sensitive ? <LockKeyhole size={15} /> : <ShieldCheck size={15} />}
                  </span>
                  <span className={styles.permissionBody}>
                    <span className={styles.permissionName}>{permission}</span>
                    <span className={styles.permissionText}>
                      {described.label}: {described.description}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
          <p className={styles.permissionFootnote}>
            {plugin.installation.grantsPermissions
              ? "The generated install command uses --grant to grant every declared permission."
              : "No --grant flag is required because no permissions are declared."}
          </p>
        </>
      ) : (
        <p className={styles.emptyNote}>
          This plugin declares no host permissions. It still contributes skills and knowledge loaded
          by the AIO-MCP runtime.
        </p>
      )}
    </PluginPanel>
  );
}
