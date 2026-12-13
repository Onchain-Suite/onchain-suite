import { cn } from "@/lib/utils";

import {
  isNearUsageLimit,
  usagePercent,
} from "@/settings/utils/settings-card-parts";

export interface UsageMeterProps {
  label: string;
  used: number;
  limit: number;
  format?: (n: number) => string;
}

const formatCount = (n: number): string => n.toLocaleString();

/** Usage bar with a "used / limit" caption, formatted numbers optional. */
export function UsageMeter({
  label,
  used,
  limit,
  format = formatCount,
}: UsageMeterProps) {
  const pct = usagePercent(used, limit);
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate text-sm text-muted-foreground">{label}</span>
        <span className="shrink-0 text-sm tabular-nums text-foreground">
          <span className="font-semibold">{format(used)}</span>
          <span className="text-muted-foreground"> / {format(limit)}</span>
        </span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full transition-all",
            isNearUsageLimit(pct) ? "bg-warning" : "bg-primary"
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
