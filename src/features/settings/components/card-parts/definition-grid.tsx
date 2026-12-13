import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface DefinitionGridItem {
  label: string;
  value: ReactNode;
}

export interface DefinitionGridProps {
  items: DefinitionGridItem[];
  className?: string;
}

/** Read-only label/value grid used across the reference cards. */
export function DefinitionGrid({ items, className }: DefinitionGridProps) {
  return (
    <dl className={cn("grid gap-x-8 gap-y-6 sm:grid-cols-2", className)}>
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {item.label}
          </dt>
          <dd className="mt-1.5 break-words text-sm text-foreground">
            {item.value ?? <span className="text-muted-foreground">-</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
