import styles from "./CatalogueLoading.module.css";

/** Accessible loading placeholder for catalogue-driven pages. */
export function CatalogueLoading({
  label = "Loading generated plugin catalogue…",
}: {
  readonly label?: string;
}) {
  return (
    <div className={styles.card} role="status" aria-live="polite">
      <span className={styles.spinner} aria-hidden="true" />
      <span className={styles.label}>{label}</span>
    </div>
  );
}
