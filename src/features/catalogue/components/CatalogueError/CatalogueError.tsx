import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import styles from "./CatalogueError.module.css";

/** Friendly error state with a retry action for catalogue loading failures. */
export function CatalogueError({
  message,
  onRetry,
}: {
  readonly message: string;
  readonly onRetry: () => void;
}) {
  return (
    <div className={styles.card} role="alert">
      <span className={styles.iconWrap} aria-hidden="true">
        <TriangleAlert size={22} />
      </span>
      <h2 className={styles.title}>The catalogue could not be loaded</h2>
      <p className={styles.message}>{message}</p>
      <Button variant="primary" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
