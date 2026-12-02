"use client";

import { formatRelativeTime } from "@/lib/date";

import type { RecentEntryRow } from "@/features/automation/hooks/use-automation-stats";

/** The last few wallets to enter the flow, with how each one ended. */
export function RecentEntries({
  recentRows,
}: {
  recentRows: RecentEntryRow[];
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <h3 className="mb-4 font-semibold">Recent entries</h3>
      {recentRows.length > 0 ? (
        <div className="space-y-3">
          {recentRows.slice(0, 6).map((entry) => (
            <div
              key={entry.id}
              className="flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {entry.wallet}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {entry.path}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    entry.outcome === "converted" ||
                    entry.outcome === "completed"
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : entry.outcome === "exited"
                        ? "bg-muted text-muted-foreground"
                        : "bg-primary/10 text-primary"
                  }`}
                >
                  {entry.outcome}
                </span>
                <span className="whitespace-nowrap text-xs text-muted-foreground">
                  {formatRelativeTime(entry.timestamp) || "-"}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex h-[280px] items-center justify-center rounded-2xl border border-dashed border-border/70 bg-muted/20 px-6 text-center">
          <div>
            <div className="text-sm font-medium text-foreground">
              No entries yet
            </div>
            <div className="mt-2 text-sm leading-6 text-muted-foreground">
              Wallets appear here as they enter the flow.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
