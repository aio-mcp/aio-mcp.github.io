import { ArrowRight, BadgeCheck, BookOpen, Compass, Cpu, MessageSquareText } from "lucide-react";
import styles from "./OrchestrationFlow.module.css";

const STEPS = [
  {
    title: "You describe the outcome",
    text: "Say what you want in plain language. No tool names, plugin IDs or schemas required.",
    icon: MessageSquareText,
  },
  {
    title: "AIO MCP finds the route",
    text: "Task categories and compact capability summaries narrow down what is relevant — without flooding the model's context.",
    icon: Compass,
  },
  {
    title: "Specialist knowledge loads",
    text: "Only the skills needed for this task arrive: code semantics, design practice, review discipline or another domain.",
    icon: BookOpen,
  },
  {
    title: "Capabilities do the work",
    text: "Deterministic tools handle parsing, diagnostics, edits, Git operations and validation in specialised engines.",
    icon: Cpu,
  },
  {
    title: "You get a verified result",
    text: "Structured output, provenance and explicit permissions make the outcome easy to inspect and trust.",
    icon: BadgeCheck,
  },
] as const;

/**
 * Explains AIO MCP's orchestration model in plain language and contrasts it
 * with a loose collection of independent MCP servers.
 */
export function OrchestrationFlow() {
  return (
    <section className={styles.section} aria-labelledby="home-flow-heading">
      <div className="container">
        <div className={styles.header}>
          <div>
            <span className={styles.eyebrow}>How AIO MCP works</span>
            <h2 id="home-flow-heading" className={styles.title}>
              Not another pile of <span className={styles.titleAccent}>MCP servers.</span>
            </h2>
          </div>
          <p className={styles.lede}>
            A collection of MCP servers exposes tools and leaves the model to work out the rest. AIO
            MCP coordinates specialist plugins instead: it discovers the right capability, loads the
            right knowledge and returns a result you can check.
          </p>
        </div>

        <ol className={styles.flow} aria-label="How a request moves through AIO MCP">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <li key={step.title} className={styles.step}>
                <div className={styles.stepTop}>
                  <span className={styles.stepNumber}>{String(index + 1).padStart(2, "0")}</span>
                  <span className={styles.iconTile} aria-hidden="true">
                    <Icon size={19} />
                  </span>
                </div>
                <h3 className={styles.stepTitle}>{step.title}</h3>
                <p className={styles.stepText}>{step.text}</p>
                {index < STEPS.length - 1 && (
                  <ArrowRight className={styles.connector} aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ol>

        <p className={styles.caption}>
          One request can combine Code Intelligence, Experience Intelligence and VCS Intelligence —
          each contributing only what the task needs.
        </p>
      </div>
    </section>
  );
}
