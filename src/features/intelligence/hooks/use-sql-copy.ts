"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const COPIED_FEEDBACK_MS = 2000;

export interface UseSqlCopyResult {
  copied: boolean;
  copy: () => void;
}

/**
 * Copies `text` to the clipboard with transient "Copied" feedback (repo idiom:
 * small state + timeout, cleared on unmount so it never fires after teardown).
 */
export function useSqlCopy(text: string): UseSqlCopyResult {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  const copy = useCallback(() => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true);
        if (timeoutRef.current !== null) {
          window.clearTimeout(timeoutRef.current);
        }
        timeoutRef.current = window.setTimeout(() => {
          setCopied(false);
          timeoutRef.current = null;
        }, COPIED_FEEDBACK_MS);
      })
      .catch(() => {
        toast.error("Failed to copy SQL to clipboard");
      });
  }, [text]);

  useEffect(
    () => () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    },
    []
  );

  return { copied, copy };
}
