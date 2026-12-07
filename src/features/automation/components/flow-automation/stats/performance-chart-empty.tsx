import {
  PERFORMANCE_EMPTY_BODY,
  PERFORMANCE_EMPTY_TITLE,
} from "@/automation/constants/performance-chart";

export function PerformanceChartEmpty() {
  return (
    <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-border/70 bg-muted/20 px-6 text-center">
      <div>
        <div className="text-sm font-medium text-foreground">
          {PERFORMANCE_EMPTY_TITLE}
        </div>
        <div className="mt-2 text-sm leading-6 text-muted-foreground">
          {PERFORMANCE_EMPTY_BODY}
        </div>
      </div>
    </div>
  );
}
