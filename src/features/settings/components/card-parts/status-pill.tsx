import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import {
  STATUS_PILL_TONE_CLASS,
  type StatusPillTone,
} from "@/settings/constants/settings-card";

export interface StatusPillProps {
  tone?: StatusPillTone;
  children: ReactNode;
}

/** Compact status pill in the reference's green/amber/neutral tones. */
export function StatusPill({ tone = "neutral", children }: StatusPillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
        STATUS_PILL_TONE_CLASS[tone]
      )}
    >
      {tone === "success" ? (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-success"
        />
      ) : null}
      {children}
    </span>
  );
}
