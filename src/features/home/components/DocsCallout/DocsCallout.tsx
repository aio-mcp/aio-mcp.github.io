import { ArrowRight, ArrowUpRight, BookOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { buttonClassName } from "@/components/ui/Button";
import styles from "./DocsCallout.module.css";

const QUICK_LINKS = [
  {
    to: "/docs/install",
    label: "Install the CLI",
    detail: "Set up AIO.Core, install plugins and connect your MCP client.",
  },
  {
    to: "/docs/plugin-manifest",
    label: "Understand the manifest",
    detail: "The authoritative shape of an AIO-MCP plugin package.",
  },
  {
    to: "/docs/build-and-test",
    label: "Build and test a plugin",
    detail: "Go from an empty project to a verified local plugin.",
  },
] as const;

/** Documentation call-to-action linking to independent docs pages. */
export function DocsCallout() {
  return (
    <section className={styles.section} aria-labelledby="home-docs-heading">
      <div className="container">
        <div className={styles.card}>
          <div className={styles.copy}>
            <span className={styles.eyebrow}>Documentation</span>
            <h2 id="home-docs-heading" className={styles.title}>
              From first install to your own <span className={styles.titleAccent}>plugin.</span>
            </h2>
            <p className={styles.text}>
              The documentation tree covers the core runtime, SDK contracts, permissions and the
              specialist plugins in the ecosystem. Each guide links back to its authoritative source
              repository.
            </p>
            <div className={styles.actions}>
              <Link className={buttonClassName("primary", "lg")} to="/docs/overview">
                <BookOpen size={18} aria-hidden="true" />
                Read the documentation
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link className={buttonClassName("secondary", "lg")} to="/docs/catalogue-automation">
                How this site updates
              </Link>
            </div>
          </div>

          <div className={styles.links}>
            {QUICK_LINKS.map((link) => (
              <Link key={link.to} className={styles.linkCard} to={link.to}>
                <span className={styles.linkText}>
                  <span className={styles.linkLabel}>{link.label}</span>
                  <span className={styles.linkDetail}>{link.detail}</span>
                </span>
                <span className={styles.linkArrow} aria-hidden="true">
                  <ArrowUpRight size={16} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
