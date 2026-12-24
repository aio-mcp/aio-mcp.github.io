import { Check, Copy, TriangleAlert } from "lucide-react";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { Button, type ButtonSize, type ButtonVariant } from "../Button";

/** Props for a copy-to-clipboard action with accessible feedback. */
export interface CopyButtonProps {
  readonly text: string;
  readonly label?: string;
  readonly copiedLabel?: string;
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly className?: string;
  readonly ariaLabel?: string;
}

/**
 * Copies text to the clipboard and exposes both visible and screen-reader
 * feedback. Used for install commands, docs code blocks and shell snippets.
 */
export function CopyButton({
  text,
  label = "Copy",
  copiedLabel = "Copied",
  variant = "onDark",
  size = "sm",
  className,
  ariaLabel,
}: CopyButtonProps) {
  const { copyState, copy } = useCopyToClipboard();

  const visibleLabel =
    copyState === "copied" ? copiedLabel : copyState === "error" ? "Copy failed" : label;
  const statusMessage =
    copyState === "copied"
      ? "Copied to clipboard"
      : copyState === "error"
        ? "Copy failed; select the text manually"
        : "";

  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={className}
        aria-label={ariaLabel}
        onClick={() => {
          void copy(text);
        }}
      >
        {copyState === "copied" ? (
          <Check size={16} aria-hidden="true" />
        ) : copyState === "error" ? (
          <TriangleAlert size={16} aria-hidden="true" />
        ) : (
          <Copy size={16} aria-hidden="true" />
        )}
        <span>{visibleLabel}</span>
      </Button>
      <span role="status" aria-live="polite" className="srOnly">
        {statusMessage}
      </span>
    </>
  );
}
