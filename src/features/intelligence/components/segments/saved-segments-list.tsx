"use client";

import {
  Alert02Icon,
  UserGroupIcon as UserGroupGlyph,
} from "@hugeicons/core-free-icons";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { hugeicon } from "@/components/common";

import { formatRelativeTime } from "@/lib/date";
import { formatCount } from "@/utils/number-format";

import { segmentRulesService } from "@/features/intelligence/segment-rules.service";
import {
  extractSegments,
  extractSegmentsPage,
  type SavedSegment,
} from "@/features/intelligence/utils/segment-builder";

const ExclamationTriangleIcon = hugeicon(
  Alert02Icon,
  "ExclamationTriangleIcon"
);
const UserGroupIcon = hugeicon(UserGroupGlyph, "UserGroupIcon");

const PAGE_SIZE = 50;

/**
 * The saved-segments column beside the builder. Pages through every segment
 * (the tab badge counts all of them, so the list must be able to show all of
 * them) and shows what each reaches per channel.
 */
export function SavedSegmentsList() {
  const query = useInfiniteQuery({
    // Its own key: the Audience tab caches the first page under
    // ["intelligence", "segments", "list"] as a plain (non-paged) query.
    queryKey: ["intelligence", "segments", "saved-pages"],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const res = await segmentRulesService.listSegmentsPage(
        pageParam,
        PAGE_SIZE
      );
      return { segments: extractSegments(res), page: extractSegmentsPage(res) };
    },
    getNextPageParam: (last, pages) =>
      last.page?.hasNextPage ? pages.length + 1 : undefined,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const segments = query.data?.pages.flatMap((p) => p.segments) ?? [];
  const total = query.data?.pages[0]?.page?.totalItems ?? null;

  return (
    <div>
      <div className="flex items-baseline justify-between px-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        <span>Saved segments</span>
        {total !== null && total > segments.length ? (
          <span className="normal-case tracking-normal">
            {formatCount(segments.length)} of {formatCount(total)}
          </span>
        ) : null}
      </div>
      <div className="mt-3 space-y-2">
        {query.isLoading ? (
          <div className="rounded-xl border border-border/60 bg-card/60 px-4 py-6 text-center text-sm text-muted-foreground">
            Loading…
          </div>
        ) : query.isError ? (
          <div className="rounded-xl border border-dashed border-border/70 bg-card/40 px-4 py-8 text-center text-sm text-muted-foreground">
            Couldn&apos;t load saved segments.
          </div>
        ) : segments.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/70 bg-card/40 px-4 py-8 text-center text-sm text-muted-foreground">
            No saved segments yet.
          </div>
        ) : (
          segments.map((segment) => (
            <SavedSegmentRow key={segment.id} segment={segment} />
          ))
        )}
        {query.hasNextPage ? (
          <button
            type="button"
            onClick={() => {
              query.fetchNextPage().catch(() => undefined);
            }}
            disabled={query.isFetchingNextPage}
            className="w-full rounded-xl border border-border/60 bg-card/60 px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/40 disabled:opacity-60"
          >
            {query.isFetchingNextPage ? "Loading…" : "Load more"}
          </button>
        ) : null}
      </div>
    </div>
  );
}

function SavedSegmentRow({ segment }: { segment: SavedSegment }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.push(`/intelligence/segments/detail/${segment.id}`)}
      className="flex w-full items-center gap-3 rounded-xl border border-border/60 bg-card/60 px-4 py-3 text-left transition-colors hover:border-border hover:bg-muted/40"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        {segment.rulesProblem ? (
          <ExclamationTriangleIcon
            aria-label="This segment's rules select nobody"
            className="h-4 w-4 text-warning"
          />
        ) : (
          <UserGroupIcon aria-hidden="true" className="h-4 w-4" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-foreground">
          {segment.name}
        </span>
        <span
          className="block truncate text-xs text-muted-foreground"
          title={segment.rulesProblem ?? undefined}
        >
          {segment.rulesProblem
            ? "Rules need fixing: matches nobody"
            : segment.reachable
              ? `${formatCount(segment.reachable.email)} email · ${formatCount(segment.reachable.push)} push`
              : (segment.description ?? "Rule-based segment")}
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
  );
}
