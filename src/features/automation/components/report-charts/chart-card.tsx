import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { CHART_HEIGHT } from "@/automation/constants/report-charts";

interface ChartCardProps {
  title: string;
  description: string;
  isEmpty: boolean;
  emptyLabel: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function ChartCard({
  title,
  description,
  isEmpty,
  emptyLabel,
  children,
  className,
}: ChartCardProps) {
  return (
    <section
      className={cn(
        "flex flex-col rounded-xl border border-border bg-card p-5",
        className
      )}
    >
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      {isEmpty ? (
        <div
          className={cn(
            "mt-4 flex items-center justify-center rounded-lg border border-dashed border-border",
            CHART_HEIGHT
          )}
        >
          <p className="text-xs text-muted-foreground">{emptyLabel}</p>
        </div>
      ) : (
        <div className="mt-4">{children}</div>
      )}
    </section>
  );
}
