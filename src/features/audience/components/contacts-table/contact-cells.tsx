"use client";

import { memo } from "react";

import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

import { ChannelDots } from "./channel-dots";
import { formatAsOf, formatUsd } from "@/audience/utils";
import type { ContactRow } from "@/audience/utils/contact-row";

/** A cell with nothing to show yet. */
const DASH = (
  <span className="text-muted-foreground">
    -<span className="sr-only">No data</span>
  </span>
);

/** The channels this contact can be reached on now; "None" when it has none. */
export const ReachCell = memo(function ReachCell({ row }: { row: ContactRow }) {
  // An opted-out email still shows, muted, so the address is not mistaken
  // for a contact with no email at all.
  const any =
    row.reach.email || row.reach.push || row.reach.x || row.emailOptOut;
  return any ? (
    <ChannelDots reach={row.reach} emailOptOut={row.emailOptOut} />
  ) : (
    <span className="text-xs text-muted-foreground">None</span>
  );
});

// The lifecycle thresholds (utils/lifecycle.ts): under 34 is at risk, 67 and
// up is engaged. The bar shares the stage badge's tints.
const healthTone = (score: number) =>
  score >= 67 ? "bg-success" : score >= 34 ? "bg-warning" : "bg-error";

/** The 0-100 health score as a bar on one axis for every row, then the score. */
export const HealthCell = memo(function HealthCell({
  row,
}: {
  row: ContactRow;
}) {
  if (typeof row.health !== "number") {
    return (
      <span className="text-xs text-muted-foreground" title="Not scored yet">
        -
      </span>
    );
  }
  const score = Math.round(row.health);
  return (
    <div
      role="img"
      aria-label={`Health ${score} out of 100`}
      className="flex items-center gap-2"
    >
      <Progress
        value={score}
        aria-hidden="true"
        className="h-1.5 w-14 shrink-0 bg-muted-foreground/20"
        indicatorClassName={healthTone(score)}
      />
      <span className="w-6 shrink-0 text-end text-xs text-muted-foreground tabular-nums">
        {score}
      </span>
    </div>
  );
});

/**
 * On-chain portfolio value, end-aligned under its title. Marked when the
 * figure is partial (a chain's data was older than the window and left out),
 * with when it is as of in the tooltip.
 */
export const ValueCell = memo(function ValueCell({ row }: { row: ContactRow }) {
  if (typeof row.portfolioUsd !== "number") return DASH;
  const asOf = formatAsOf(row.onchainAsOf);
  const title = [
    "Portfolio value",
    asOf,
    row.onchainPartial
      ? "partial: some chains have data older than 90 days"
      : null,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <span className="font-medium text-foreground tabular-nums" title={title}>
      {formatUsd(row.portfolioUsd)}
      {row.onchainPartial ? (
        <span className="ms-0.5 text-muted-foreground" aria-label="partial">
          *
        </span>
      ) : null}
    </span>
  );
});

/** The first two tags, then +N for the rest. */
export const TagsCell = memo(function TagsCell({ row }: { row: ContactRow }) {
  if (row.tags.length === 0) return DASH;
  const shown = row.tags.slice(0, 2);
  const rest = row.tags.length - shown.length;
  return (
    <span
      className="flex min-w-0 items-center gap-1"
      title={row.tags.join(", ")}
    >
      {shown.map((tag) => (
        <Badge
          key={tag}
          variant="outline"
          className="max-w-28 truncate font-normal text-muted-foreground"
        >
          {tag}
        </Badge>
      ))}
      {rest > 0 ? (
        <Badge
          variant="outline"
          className="font-normal text-muted-foreground tabular-nums"
        >
          +{rest}
        </Badge>
      ) : null}
    </span>
  );
});

export const LastSeenCell = memo(function LastSeenCell({
  row,
}: {
  row: ContactRow;
}) {
  return row.lastActive ? (
    <span className="whitespace-nowrap text-muted-foreground">
      {row.lastActive}
    </span>
  ) : (
    DASH
  );
});
