import { memo, useMemo } from "react";

import { cn } from "@/lib/utils";

import {
  ACTIVITY_SKELETON_KEYS,
  EVENT_TONE,
} from "@/campaigns/constants/campaign-detail";
import { toActivityRows } from "@/campaigns/utils/campaign-detail-activity";
import { relTime } from "@/campaigns/utils/campaign-detail-format";

interface RecentActivityProps {
  events: unknown;
  loading: boolean;
  error: boolean;
}

export const RecentActivity = memo(function RecentActivity({
  events,
  loading,
  error,
}: RecentActivityProps) {
  const rows = useMemo(() => toActivityRows(events), [events]);

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-base font-semibold text-foreground">
        Recent activity
      </h2>
      <div className="mt-4">
        {loading ? (
          <div className="space-y-2">
            {ACTIVITY_SKELETON_KEYS.map((k) => (
              <div key={k} className="h-8 animate-pulse rounded bg-muted/40" />
            ))}
          </div>
        ) : error || rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No recent activity to show yet.
          </p>
        ) : (
          <ul className="space-y-1">
            {rows.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between gap-3 py-1.5 text-sm"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate font-mono text-xs text-foreground">
                    {r.who ?? " - "}
                  </span>
                  <span
                    className={cn(
                      "rounded-md px-1.5 py-0.5 text-xs font-medium capitalize",
                      EVENT_TONE[r.type] ?? "bg-muted text-muted-foreground"
                    )}
                  >
                    {r.type}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {r.channel}
                  </span>
                </span>
                {r.when ? (
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {relTime(r.when)}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
});
