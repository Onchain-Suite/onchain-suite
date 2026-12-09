import { RefreshIcon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { cn } from "@/lib/utils";

import type { ReportProgress } from "@/automation/automation-report.service";
import { formatCount } from "@/automation/utils/report-chart-format";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");

interface StatsToolbarProps {
  progress: ReportProgress | null;
  updatedAt: Date | null;
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function StatsToolbar({
  progress,
  updatedAt,
  isRefreshing,
  onRefresh,
}: StatsToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      {progress ? (
        <span className="text-xs text-muted-foreground">
          reading stats {formatCount(progress.current)}/
          {formatCount(progress.total)}
        </span>
      ) : updatedAt ? (
        <span className="text-xs text-muted-foreground">
          Updated {updatedAt.toLocaleTimeString()}
        </span>
      ) : null}
      <Button
        variant="outline"
        size="sm"
        className="rounded-lg"
        onClick={onRefresh}
        disabled={isRefreshing}
      >
        <ArrowPathIcon
          aria-hidden="true"
          className={cn("mr-1.5 h-4 w-4", isRefreshing && "animate-spin")}
        />
        Refresh
      </Button>
    </div>
  );
}
