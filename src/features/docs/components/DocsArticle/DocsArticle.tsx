import { isValidElement, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import ReactMarkdown, { type Components } from "react-markdown";
import { Link } from "react-router-dom";
import remarkGfm from "remark-gfm";
import { slugifyHeading } from "../../markdown-headings";
import styles from "./DocsArticle.module.css";

function textContent(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textContent).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textContent(node.props.children);
  return "";
}

const markdownComponents: Components = {
  h2: ({ children }) => <h2 id={slugifyHeading(textContent(children))}>{children}</h2>,
  h3: ({ children }) => <h3 id={slugifyHeading(textContent(children))}>{children}</h3>,
  a: ({ href, children }) => {
    if (!href) return <>{children}</>;
    if (/^https?:\/\//i.test(href)) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer">
          {children}
          <ArrowUpRight size={13} aria-hidden="true" className={styles.externalIcon} />
        </a>
      );
    }
    if (href.startsWith("/")) return <Link to={href}>{children}</Link>;
    return <a href={href}>{children}</a>;
  },
};

/**
 * Renders one documentation Markdown document with GFM tables/lists and
 * heading ids that match the generated table of contents.
 */
export function DocsArticle({ markdown }: { readonly markdown: string }) {
  return (
    <div className={styles.prose}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
