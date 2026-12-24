import { ArrowRight, BookOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { BrandMark } from "@/components/ui/BrandMark";
import { buttonClassName } from "@/components/ui/Button";
import styles from "./NotFoundPage.module.css";

/** Styled SPA fallback rendered for unmatched routes served through 404.html. */
export function NotFoundPage() {
  return (
    <section className={styles.page} aria-labelledby="not-found-heading">
      <div className={`container ${styles.inner}`}>
        <div>
          <span className={styles.code} aria-hidden="true">
            404
          </span>
          <span className={styles.eyebrow}>Off the catalogue</span>
          <h1 id="not-found-heading" className={styles.title}>
            This route drifted out of orbit.
          </h1>
          <p className={styles.text}>
            The address is not part of the site, or it belonged to a different deployment root. The
            catalogue and documentation tree are still right here.
          </p>
          <div className={styles.actions}>
            <Link className={buttonClassName("primary", "lg")} to="/plugins">
              Explore the catalogue
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link className={buttonClassName("secondary", "lg")} to="/">
              Back to home
            </Link>
            <Link className={buttonClassName("ghost", "lg")} to="/docs/overview">
              <BookOpen size={17} aria-hidden="true" />
              Read the docs
            </Link>
          </div>
        </div>

        <div className={styles.panel} aria-hidden="true">
          <div className={styles.panelHeader}>
            <BrandMark className={styles.mark} />
            <div>
              <div className={styles.panelTitle}>Route diagnostics</div>
            </div>
          </div>
          <div className={styles.path}>GET {window.location.pathname}</div>
          <div className={styles.rows}>
            <div className={styles.row}>
              <span>Deployment base</span>
              <strong>/</strong>
            </div>
            <div className={styles.row}>
              <span>Router</span>
              <strong>react-router-dom</strong>
            </div>
            <div className={styles.row}>
              <span>Fallback document</span>
              <strong>404.html</strong>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
