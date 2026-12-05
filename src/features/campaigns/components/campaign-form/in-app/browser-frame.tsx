import type { ReactNode } from "react";

interface BrowserFrameProps {
  domain: string;
  children: ReactNode;
}

/** A mock browser frame the web placements render inside. */
export function BrowserFrame({ domain, children }: BrowserFrameProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-muted/40">
      <div className="flex items-center gap-2 border-b border-border bg-background/60 px-3 py-2">
        <span className="flex gap-1">
          <span className="h-2 w-2 rounded-full bg-muted-foreground/40" />
          <span className="h-2 w-2 rounded-full bg-muted-foreground/40" />
          <span className="h-2 w-2 rounded-full bg-muted-foreground/40" />
        </span>
        <span className="ml-1 truncate rounded bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
          {domain}
        </span>
        <span className="ml-auto rounded bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
          0x1A2b…9F3e
        </span>
      </div>
      <div className="relative min-h-[240px] p-4">{children}</div>
    </div>
  );
}
