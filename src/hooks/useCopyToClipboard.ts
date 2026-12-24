import { useEffect, useRef, useState, useCallback } from "react";

/** State of the most recent clipboard operation. */
export type CopyState = "idle" | "copied" | "error";

async function copyWithFallback(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();

  try {
    const succeeded = document.execCommand("copy");
    if (!succeeded) throw new Error("The browser rejected the copy command.");
  } finally {
    textarea.remove();
  }
}

/**
 * Copies text to the clipboard and exposes a short-lived success/error state.
 * Timers are cleaned up on unmount to avoid updating stale components.
 */
export function useCopyToClipboard(resetDelayMs = 2200): {
  readonly copyState: CopyState;
  readonly copy: (text: string) => Promise<void>;
} {
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const resetTimer = useRef<number | null>(null);

  const clearResetTimer = useCallback(() => {
    if (resetTimer.current !== null) {
      window.clearTimeout(resetTimer.current);
      resetTimer.current = null;
    }
  }, []);

  useEffect(() => clearResetTimer, [clearResetTimer]);

  const copy = useCallback(
    async (text: string): Promise<void> => {
      clearResetTimer();
      try {
        await copyWithFallback(text);
        setCopyState("copied");
      } catch {
        setCopyState("error");
      }

      resetTimer.current = window.setTimeout(() => {
        setCopyState("idle");
        resetTimer.current = null;
      }, resetDelayMs);
    },
    [clearResetTimer, resetDelayMs],
  );

  return { copyState, copy };
}
