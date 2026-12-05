"use client";

import { BeakerIcon as BeakerGlyph } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import { cn } from "@/lib/utils";

const BeakerIcon = hugeicon(BeakerGlyph, "BeakerIcon");

interface SendTestToggleProps {
  open: boolean;
  onToggle: () => void;
}

/** "Send a test" reveals an inline field on click. */
export function SendTestToggle({ open, onToggle }: SendTestToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
        open
          ? "border-primary bg-primary/10 text-link"
          : "border-border text-foreground hover:bg-muted"
      )}
    >
      <BeakerIcon aria-hidden="true" className="h-4 w-4" />
      Send a test
    </button>
  );
}
