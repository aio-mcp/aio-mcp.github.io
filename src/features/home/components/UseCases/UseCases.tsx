import { ArrowRight, Blocks, Code2, GitPullRequest, Palette } from "lucide-react";
import { Link } from "react-router-dom";
import styles from "./UseCases.module.css";

const USE_CASES = [
  {
    tag: "Code Intelligence",
    title: "Understand and change code with precision.",
    text: "Give the model real symbol navigation, diagnostics and targeted edits. Language modules for TypeScript, C#, Python and Rust plug into the same engine, so every edit uses the same parser and edit rules.",
    linkLabel: "Explore Code Intelligence",
    to: "/plugins/code-intelligence",
    icon: Code2,
  },
  {
    tag: "Experience Intelligence",
    title: "Design interfaces people can actually use.",
    text: "Bring accessibility, responsive layout, interaction, content and visual guidance into the workflow before the UI is written. The model loads only the design skills the current task needs.",
    linkLabel: "Explore Experience Intelligence",
    to: "/plugins/experience-intelligence",
    icon: Palette,
  },
  {
    tag: "VCS Intelligence",
    title: "Ship changes with evidence, not guesswork.",
    text: "Inspect diffs, prepare reviews, resolve conflicts and operate GitHub or GitLab through structured, verified operations. Code-aware review combines Git history with language understanding.",
    linkLabel: "Explore VCS Intelligence",
    to: "/plugins/vcs-intelligence",
    icon: GitPullRequest,
  },
  {
    tag: "One open platform",
    title: "Add capabilities without rebuilding your stack.",
    text: "Manifests declare capabilities, skills, dependencies and permissions. AIO MCP discovers them progressively, connects plugins through shared project context and lets each capability build on the last.",
    linkLabel: "See how the platform works",
    to: "/docs/architecture",
    icon: Blocks,
  },
] as const;

/** Outcome-focused section that explains why each pillar matters to users. */
export function UseCases() {
  return (
    <section className={styles.section} aria-labelledby="home-use-cases-heading">
      <div className="container">
        <div className={styles.header}>
          <div>
            <span className={styles.eyebrow}>What you can do</span>
            <h2 id="home-use-cases-heading" className={styles.title}>
              Real work, <span className={styles.titleAccent}>not just tool calls.</span>
            </h2>
          </div>
          <p className={styles.lede}>
            AIO MCP is a small runtime with a focused set of specialist plugins. Each one gives a
            model real leverage in a part of the job where generic chat alone falls short — and they
            are designed to work together on the same project.
          </p>
        </div>

        <div className={styles.grid}>
          {USE_CASES.map((useCase) => {
            const Icon = useCase.icon;
            return (
              <article key={useCase.title} className={styles.card}>
                <div className={styles.cardTop}>
                  <span className={styles.iconTile} aria-hidden="true">
                    <Icon size={22} />
                  </span>
                  <span className={styles.tag}>{useCase.tag}</span>
                </div>
                <h3 className={styles.cardTitle}>{useCase.title}</h3>
                <p className={styles.cardText}>{useCase.text}</p>
                <Link className={styles.cardLink} to={useCase.to}>
                  {useCase.linkLabel}
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
