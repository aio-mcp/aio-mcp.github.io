import styles from "./Button.module.css";

/** Visual variants supported by the shared button styles. */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "dark" | "onDark";

/** Size scale supported by the shared button styles. */
export type ButtonSize = "sm" | "md" | "lg";

/**
 * Builds the class string for a button-like element (including router links)
 * without duplicating variant markup.
 */
export function buttonClassName(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  extraClassName?: string,
): string {
  const classes = [styles.base ?? "", styles[size] ?? "", styles[variant] ?? ""];
  if (extraClassName) classes.push(extraClassName);
  return classes.filter(Boolean).join(" ");
}
