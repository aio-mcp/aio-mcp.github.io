import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { buttonClassName } from "@/components/ui/Button";
import { DocsArticle } from "@/features/docs/components/DocsArticle";
import { DocsPager } from "@/features/docs/components/DocsPager";
import { DocsSidebar } from "@/features/docs/components/DocsSidebar";
import { DocsToc } from "@/features/docs/components/DocsToc";
import { getDocsMarkdown } from "@/features/docs/docs-content";
import { DEFAULT_DOC_ID, findDocLocation } from "@/features/docs/docs-navigation";
import { extractTableOfContents } from "@/features/docs/markdown-headings";
import styles from "./DocsPage.module.css";

/** Documentation route: header, tree navigation, Markdown article and on-page TOC. */
export function DocsPage() {
  const { docId } = useParams<{ docId: string }>();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    setNavOpen(false);
  }, [docId]);

  const resolved = useMemo(() => findDocLocation(docId ?? ""), [docId]);
  const markdown = useMemo(() => (resolved ? getDocsMarkdown(resolved.item.id) : null), [resolved]);
  const toc = useMemo(() => (markdown ? extractTableOfContents(markdown) : []), [markdown]);

  if (!resolved || markdown === null) {
    return (
      <div>
        <section className={styles.hero}>
          <div className="container">
            <nav className={styles.breadcrumb} aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <Link to={`/docs/${DEFAULT_DOC_ID}`}>Docs</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Not found</span>
            </nav>
            <span className={styles.eyebrow}>
              <span className={styles.eyebrowDot} aria-hidden="true" />
              Documentation
            </span>
            <h1 className={styles.title}>Guide not found</h1>
          </div>
        </section>
        <div className="container">
          <div className={styles.notFound}>
            <h2 className={styles.notFoundTitle}>That documentation page does not exist</h2>
            <p className={styles.notFoundText}>
              Documentation pages are maintained locally and linked from the navigation tree. The
              page <code>{docId ?? ""}</code> is not part of the current guide.
            </p>
            <Link className={buttonClassName("primary", "md")} to={`/docs/${DEFAULT_DOC_ID}`}>
              Back to documentation overview
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <header className={styles.hero}>
        <div className="container">
          <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to={`/docs/${DEFAULT_DOC_ID}`}>Docs</Link>
            <span aria-hidden="true">/</span>
            <span>{resolved.group.title}</span>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{resolved.item.title}</span>
          </nav>
          <span className={styles.eyebrow}>
            <span className={styles.eyebrowDot} aria-hidden="true" />
            Documentation · {resolved.group.title}
          </span>
          <h1 className={styles.title}>{resolved.item.title}</h1>
          <p className={styles.summary}>{resolved.item.summary}</p>
        </div>
      </header>

      <div className={`container ${styles.layout}`}>
        <div className={styles.mobileBar}>
          <button
            type="button"
            className={styles.menuButton}
            aria-expanded={navOpen}
            aria-controls="docs-sidebar-panel"
            onClick={() => setNavOpen((current) => !current)}
          >
            <span className={styles.menuLabel}>
              {navOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
              {navOpen ? "Close documentation menu" : "Documentation menu"}
            </span>
            <ChevronDown
              size={16}
              aria-hidden="true"
              style={{ transform: navOpen ? "rotate(180deg)" : undefined }}
            />
          </button>
        </div>

        <div
          id="docs-sidebar-panel"
          className={`${styles.sidebar} ${navOpen ? styles.sidebarOpen : ""}`.trim()}
        >
          <DocsSidebar onNavigate={() => setNavOpen(false)} />
        </div>

        <article className={styles.article}>
          <DocsArticle markdown={markdown} />
          <DocsPager previous={resolved.previous} next={resolved.next} />
        </article>

        <div className={styles.tocColumn}>
          <DocsToc entries={toc} />
        </div>
      </div>
    </div>
  );
}
