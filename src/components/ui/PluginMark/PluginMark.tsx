import { useState, type CSSProperties } from "react";
import type { CataloguePlugin } from "@/domain/catalogue/contract";
import styles from "./PluginMark.module.css";

/** Sizes available for plugin marks across cards and detail headers. */
export type PluginMarkSize = "sm" | "md" | "lg" | "xl";

/** Minimal plugin fields required to render a mark. */
export type PluginMarkData = Pick<CataloguePlugin, "name" | "slug" | "iconUrl">;

const SIZE_CLASSES: Readonly<Record<PluginMarkSize, string>> = {
  sm: styles.sm ?? "",
  md: styles.md ?? "",
  lg: styles.lg ?? "",
  xl: styles.xl ?? "",
};

function hashHue(seed: string): number {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 360;
  }
  return (hash + 150) % 360;
}

function initialsFor(name: string): string {
  const withoutBrand = name.replace(/\bAIO\b/gi, " ").trim();
  const words = withoutBrand.split(/[^A-Za-z0-9+#]+/).filter((word) => word.length > 0);

  if (words.length === 0) return "AI";
  const first = words[0] ?? "";
  if (words.length === 1) return first.slice(0, 2).toUpperCase();
  const second = words[1] ?? "";
  return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
}

function MarkVisual({
  iconUrl,
  initials,
}: {
  readonly iconUrl: string | null;
  readonly initials: string;
}) {
  const [failed, setFailed] = useState(false);

  if (iconUrl && !failed) {
    return (
      // The error handler only swaps to the monogram fallback; it is not an
      // interactive element handler, so the jsx-a11y heuristic is a false positive.
      // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
      <img
        className={styles.image}
        src={iconUrl}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <span className={styles.initials} aria-hidden="true">
      {initials}
    </span>
  );
}

/**
 * Renders a plugin logo when available, falling back to a deterministic
 * two-letter monogram whose hue is derived from the plugin slug.
 */
export function PluginMark({
  plugin,
  size = "md",
}: {
  readonly plugin: PluginMarkData;
  readonly size?: PluginMarkSize;
}) {
  const style = { "--mark-hue": hashHue(plugin.slug) } as CSSProperties;
  return (
    <span
      className={`${styles.mark} ${SIZE_CLASSES[size]}`}
      style={style}
      role="img"
      aria-label={`${plugin.name} icon`}
    >
      <MarkVisual
        key={plugin.iconUrl ?? "monogram"}
        iconUrl={plugin.iconUrl}
        initials={initialsFor(plugin.name)}
      />
    </span>
  );
}
