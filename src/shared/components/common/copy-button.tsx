"use client";

import { Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { hugeicon } from "@/components/common/hugeicon";

const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");
const ClipboardDocumentIcon = hugeicon(Copy01Icon, "ClipboardDocumentIcon");

export interface CopyButtonProps {
  value: string;
  label?: string;
  className?: string;
}

/**
 * Small icon button that copies `value` to the clipboard and shows a
 * checkmark "copied" state for a moment. Reusable wherever a code/value
 * block needs a copy affordance.
 */
export function CopyButton({
  value,
  label = "Copy",
  className,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  const handleCopy = () => {
    navigator.clipboard
      .writeText(value)
      .then(() => {
        setCopied(true);
        if (timeoutRef.current !== null) {
          window.clearTimeout(timeoutRef.current);
        }
        timeoutRef.current = window.setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => toast.error("Couldn't copy to clipboard"));
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Copied" : label}
      title={copied ? "Copied" : label}
      className={`inline-flex shrink-0 items-center justify-center rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground ${className ?? ""}`}
    >
      {copied ? (
        <CheckIcon className="h-3.5 w-3.5 text-success" aria-hidden="true" />
      ) : (
        <ClipboardDocumentIcon className="h-3.5 w-3.5" aria-hidden="true" />
      )}
    </button>
  );
}
