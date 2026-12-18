import { useEffect, useState } from "react";

export type CopyStatus = "idle" | "copied" | "failed";

// Copies text to the clipboard. "copied" goes back to "idle" after 2 seconds; "failed" stays until the next try.
export function useCopy(text: string) {
  const [status, setStatus] = useState<CopyStatus>("idle");

  useEffect(() => {
    if (status !== "copied") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return { status, copy };
}
