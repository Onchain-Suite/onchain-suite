import type { ReactNode } from "react";

interface RosterEmptyStateProps {
  title: string;
  children: ReactNode;
}

/** The dashed "nothing here yet" box an account settings list falls back to. */
export function RosterEmptyState({ title, children }: RosterEmptyStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-border/70 bg-background/40 px-6 py-10 text-center">
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{children}</p>
    </div>
  );
}
