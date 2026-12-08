import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { CHART_HEIGHT } from "@/features/automation/constants/report-charts";

export interface ChartCardProps {
  title: string;
  description: string;
  isEmpty: boolean;
  emptyLabel: string;
  children: ReactNode;
  className?: string;
  /** Controls beside the title, e.g. the date-range picker. */
  action?: ReactNode;
}

/** A report chart's frame: title, one-line definition, then the plot or why
 *  there is none. */
export function ChartCard({
  title,
  description,
  isEmpty,
  emptyLabel,
  children,
  className,
  action,
}: ChartCardProps) {
  return (
    <section
      className={cn(
        "flex flex-col rounded-xl border border-border bg-card p-5",
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        </div>
        {action}
      </div>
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
