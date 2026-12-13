import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface StatTileProps {
  label: string;
  children: ReactNode;
  className?: string;
}

/** Labeled tile (Plan / Price / Billing / Status) used on the billing summary. */
export function StatTile({ label, children, className }: StatTileProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border/60 bg-background/40 px-4 py-3.5",
        className
      )}
    >
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-1.5 text-sm font-medium text-foreground">
        {children}
      </div>
    </div>
  );
}
