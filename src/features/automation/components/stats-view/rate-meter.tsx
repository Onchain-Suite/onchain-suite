import { NoValue } from "@/automation/components/no-value";
import {
  formatPercent,
  meterWidth,
  type RateMeterData,
} from "@/automation/utils/stats-view";

type RateMeterProps = Pick<RateMeterData, "label" | "value" | "hint">;

/**
 * A meter, deliberately not another tile: these three are ratios, so the bar
 * carries the magnitude the way a large number cannot.
 */
export function RateMeter({ label, value, hint }: RateMeterProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
          {formatPercent(value) ?? <NoValue />}
        </p>
      </div>
      <div
        role="presentation"
        className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out motion-reduce:transition-none"
          style={{ width: `${meterWidth(value)}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
