import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { BrandMark } from "@/components/ui/BrandMark";
import { GitHubIcon } from "@/components/ui/GitHubIcon";
import styles from "./SiteHeader.module.css";

const NAV_ITEMS = [
  { to: "/", label: "Home", end: true },
  { to: "/plugins", label: "Plugins", end: false },
  { to: "/docs", label: "Docs", end: false },
] as const;

function desktopNavLinkClass({ isActive }: { isActive: boolean }): string {
  const base = styles.navLink ?? "";
  return isActive ? `${base} ${styles.navLinkActive ?? ""}`.trim() : base;
}

/** Sticky primary navigation with a keyboard-accessible mobile disclosure. */
export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  return (
    <header className={styles.header}>
      <div className={`container ${styles.headerInner}`}>
        <Link to="/" className={styles.brand} aria-label="AIO MCP home">
          <BrandMark className={styles.brandMark} />
          <span className={styles.brandText}>
            <span className={styles.brandName}>AIO MCP</span>
            <span className={styles.brandSub}>Organisation</span>
          </span>
        </Link>

        <nav className={styles.desktopNav} aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={desktopNavLinkClass}>
              {item.label}
            </NavLink>
          ))}
          <a
            className={styles.githubLink}
            href="https://github.com/aio-mcp"
            target="_blank"
            rel="noopener noreferrer"
          >
            <GitHubIcon size={17} />
            <span>GitHub</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </nav>

        <button
          type="button"
          className={styles.menuButton}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={() => setMenuOpen((current) => !current)}
        >
          {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
      </div>

      <div id="mobile-navigation" className={styles.mobilePanel} hidden={!menuOpen}>
        <nav className={styles.mobileNav} aria-label="Mobile navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={desktopNavLinkClass}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
          <a
            className={styles.mobileGithub}
            href="https://github.com/aio-mcp"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMenuOpen(false)}
          >
            <GitHubIcon size={18} />
            <span>AIO MCP on GitHub</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </nav>
      </div>
    </header>
  );
}
