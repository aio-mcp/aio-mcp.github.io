import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { BrandMark } from "@/components/ui/BrandMark";
import { GitHubIcon } from "@/components/ui/GitHubIcon";
import styles from "./SiteFooter.module.css";

const DOCUMENTATION_LINKS = [
  { to: "/docs/overview", label: "Documentation overview" },
  { to: "/docs/install", label: "Install AIO-MCP" },
  { to: "/docs/plugin-manifest", label: "Plugin manifest" },
  { to: "/docs/catalogue-automation", label: "Catalogue automation" },
] as const;

const ECOSYSTEM_LINKS = [
  {
    href: "https://github.com/aio-mcp/core",
    label: "Core runtime & SDK",
  },
  {
    href: "https://github.com/aio-mcp/code-intelligence",
    label: "Code Intelligence",
  },
  {
    href: "https://github.com/aio-mcp/experience-intelligence",
    label: "Experience Intelligence",
  },
  {
    href: "https://github.com/aio-mcp/vcs-intelligence",
    label: "VCS Intelligence",
  },
] as const;

/** Dark site footer with independent documentation and ecosystem links. */
export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.grid}>
          <div className={styles.brandBlock}>
            <Link to="/" className={styles.brandLink} aria-label="AIO MCP home">
              <BrandMark className={styles.brandMark} />
              <span className={styles.brandName}>AIO MCP</span>
            </Link>
            <p className={styles.blurb}>
              An all-in-one Model Context Protocol platform where specialist plugins contribute
              deterministic capabilities, reviewed skills and composable workflows.
            </p>
            <a
              className={styles.orgLink}
              href="https://github.com/aio-mcp"
              target="_blank"
              rel="noopener noreferrer"
            >
              <GitHubIcon size={17} />
              github.com/aio-mcp
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>

          <div>
            <h2 className={styles.columnTitle}>Explore</h2>
            <ul className={styles.linkList}>
              <li>
                <Link className={styles.link} to="/">
                  Home
                </Link>
              </li>
              <li>
                <Link className={styles.link} to="/plugins">
                  Plugin catalogue
                </Link>
              </li>
              <li>
                <Link className={styles.link} to="/docs/overview">
                  Documentation
                </Link>
              </li>
              <li>
                <Link className={styles.link} to="/docs/catalogue-automation">
                  How the catalogue updates
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className={styles.columnTitle}>Documentation</h2>
            <ul className={styles.linkList}>
              {DOCUMENTATION_LINKS.map((item) => (
                <li key={item.to}>
                  <Link className={styles.link} to={item.to}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className={styles.columnTitle}>Ecosystem</h2>
            <ul className={styles.linkList}>
              {ECOSYSTEM_LINKS.map((item) => (
                <li key={item.href}>
                  <a
                    className={styles.link}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {item.label}
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className={styles.bottom}>
          <span>© {year} AIO MCP · Open infrastructure for the Model Context Protocol.</span>
        </div>
      </div>
    </footer>
  );
}
