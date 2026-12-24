import { Outlet } from "react-router-dom";
import { SiteFooter } from "../SiteFooter";
import { SiteHeader } from "../SiteHeader";
import styles from "./SiteLayout.module.css";

/** Shared page frame: skip link, sticky header, routed main and footer. */
export function SiteLayout() {
  return (
    <div className={styles.site}>
      <a className="skipLink" href="#main-content">
        Skip to main content
      </a>
      <SiteHeader />
      <main id="main-content" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
