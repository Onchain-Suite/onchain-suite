"use client";

import { UserGroupIcon } from "@heroicons/react/24/outline";
import { useRouter } from "next/navigation";

import { formatRelativeTime } from "@/lib/date";

import type { SavedSegment } from "../../utils/segment-builder";
import { formatCount } from "@/shared/utils/number-format";

/** The saved-segments column beside the builder. */
export function SavedSegmentsList({
  segments,
  isLoading,
}: {
  segments: SavedSegment[];
  isLoading: boolean;
}) {
  const router = useRouter();
  return (
    <div>
      <div className="px-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Saved segments
      </div>
      <div className="mt-3 space-y-2">
        {isLoading ? (
          <div className="rounded-xl border border-border/60 bg-card/60 px-4 py-6 text-center text-sm text-muted-foreground">
            Loading…
          </div>
        ) : segments.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/70 bg-card/40 px-4 py-8 text-center text-sm text-muted-foreground">
            No saved segments yet.
          </div>
        ) : (
          segments.map((segment) => (
            <button
              key={segment.id}
              type="button"
              onClick={() =>
                router.push(`/intelligence/segments/detail/${segment.id}`)
              }
              className="flex w-full items-center gap-3 rounded-xl border border-border/60 bg-card/60 px-4 py-3 text-left transition-colors hover:border-border hover:bg-muted/40"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <UserGroupIcon aria-hidden="true" className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-foreground">
                  {segment.name}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {segment.description ?? "Rule-based segment"}
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-sm font-semibold tabular-nums text-foreground">
                  {segment.size === null || segment.size === undefined
                    ? "-"
                    : formatCount(segment.size)}
                </span>
                {segment.updatedAt ? (
                  <span className="block text-[11px] text-muted-foreground">
                    synced {formatRelativeTime(segment.updatedAt) ?? "recently"}
                  </span>
                ) : null}
              </span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
