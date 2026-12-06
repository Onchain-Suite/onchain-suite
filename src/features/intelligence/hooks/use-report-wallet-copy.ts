"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const COPIED_RESET_MS = 1500;

/** Copy `value` to the clipboard; `copied` resets after a short delay. */
export function useReportWalletCopy(value: string) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  const copy = useCallback(() => {
    navigator.clipboard
      .writeText(value)
      .then(() => {
        setCopied(true);
        if (timeoutRef.current !== null)
          window.clearTimeout(timeoutRef.current);
        timeoutRef.current = window.setTimeout(() => {
          setCopied(false);
          timeoutRef.current = null;
        }, COPIED_RESET_MS);
      })
      .catch(() => toast.error("Failed to copy address"));
  }, [value]);

  // Clear a pending reset on unmount (the original left it running).
  useEffect(
    () => () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    },
    []
  );

  return { copied, copy };
}
