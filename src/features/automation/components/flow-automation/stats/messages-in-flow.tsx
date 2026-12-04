"use client";

import { InformationCircleIcon } from "@hugeicons/core-free-icons";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import {
  inAppEngagementMissing,
  type MessageRow,
  opensNoteOf,
} from "@/features/automation/utils/message-stats";
import {
  formatOpenRange,
  formatRate,
  OPEN_RANGE_EXPLANATION,
} from "@/features/campaigns/utils/human-engagement";
import { Icon } from "@/shared/components/common/hugeicon";

function ClickedCell({ row }: { row: MessageRow }) {
  const c = row.counts;
  if (!c?.engagementAvailable) return <>-</>;
  if (c.human.humanClicks === null) {
    return <>{(c.clicks ?? c.clicked).toLocaleString()}</>;
  }
  return (
    <span className="flex flex-col items-end">
      <span>
        {c.human.humanClicks.toLocaleString()}
        {c.human.humanClickRate !== null ? (
          <span className="text-muted-foreground">
            {" "}
            · {formatRate(c.human.humanClickRate)}
          </span>
        ) : null}
      </span>
      {c.clicked !== c.human.humanClicks ? (
        <span className="text-xs text-muted-foreground">
          {c.clicked.toLocaleString()} incl. scanners
        </span>
      ) : null}
    </span>
  );
}

function OpenedCell({ row }: { row: MessageRow }) {
  const c = row.counts;
  if (!c?.engagementAvailable) return <>-</>;
  const { opens } = c.human;
  if (!opens) return <>{c.opened.toLocaleString()}</>;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="flex cursor-help flex-col items-end">
          <span>{formatOpenRange(opens)}</span>
          <span className="text-xs text-muted-foreground">
            Apple {opens.apple.toLocaleString()} · machine{" "}
            {opens.machine.toLocaleString()} · raw {opens.raw.toLocaleString()}
          </span>
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">
        {OPEN_RANGE_EXPLANATION}
      </TooltipContent>
    </Tooltip>
  );
}

function OpensHeader({ note }: { note: string | null }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex cursor-help items-center gap-1">
          Opened / Viewed
          <Icon icon={InformationCircleIcon} className="size-3.5" />
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs normal-case tracking-normal">
        {note ? `${note} ` : ""}
        {OPEN_RANGE_EXPLANATION}
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * The automation Stats tab's per-message table. Clicks and goal conversions
 * come first and count people (scanner clicks taken out); opens sit last and
 * muted, as a range, because Apple Mail Privacy Protection and bots inflate
 * them. Older data without the human fields shows the plain counts it
 * always did.
 */
export function MessagesInFlow({
  rows,
  hasGoal = false,
}: {
  rows: MessageRow[];
  /** Show the goal conversions column (the journey has a goal). */
  hasGoal?: boolean;
}) {
  const hasCounts = rows.some((r) => r.counts !== null);
  const inAppUntracked = inAppEngagementMissing(rows);
  const showGoal =
    hasGoal || rows.some((r) => (r.counts?.goalConversions ?? 0) > 0);
  const columns = showGoal ? 5 : 4;
  return (
    <div className="rounded-xl border border-border bg-card shadow-sm">
      <div className="flex items-center justify-between border-b border-border px-6 py-4">
        <h3 className="font-semibold">Messages in this flow</h3>
        <span className="text-xs text-muted-foreground">
          In the order they send
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-border/50 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <th className="px-6 py-3">Message</th>
              <th className="px-6 py-3 text-right">Sent</th>
              <th className="px-6 py-3 text-right">Clicked</th>
              {showGoal ? (
                <th className="px-6 py-3 text-right">Goal conversions</th>
              ) : null}
              <th className="px-6 py-3 text-right font-normal opacity-70">
                <OpensHeader note={opensNoteOf(rows)} />
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length > 0 ? (
              rows.map((m) => (
                <tr
                  key={m.id}
                  className="border-b border-border/50 last:border-0"
                >
                  <td className="px-6 py-4">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {m.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {m.channel}
                      </p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right tabular-nums text-foreground">
                    {m.counts ? m.counts.sent.toLocaleString() : "-"}
                  </td>
                  <td className="px-6 py-4 text-right tabular-nums text-foreground">
                    <ClickedCell row={m} />
                  </td>
                  {showGoal ? (
                    <td className="px-6 py-4 text-right tabular-nums text-foreground">
                      {typeof m.counts?.goalConversions === "number"
                        ? m.counts.goalConversions.toLocaleString()
                        : "-"}
                    </td>
                  ) : null}
                  <td className="px-6 py-4 text-right tabular-nums text-muted-foreground">
                    <OpenedCell row={m} />
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns}
                  className="px-6 py-16 text-center text-sm text-muted-foreground"
                >
                  Add a Send Email or Send In-App step to see it here.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="border-t border-border/50 px-6 py-3 text-xs leading-relaxed text-muted-foreground">
        Each message is measured against the wallets that reached it.
        {hasCounts
          ? ` Opens and clicks are counted once per recipient${
              inAppUntracked
                ? "; in-app views and clicks aren't tracked yet, so those steps show -."
                : "."
            }`
          : " Per-message delivery counts appear here once a message has sent."}
        {showGoal
          ? " A goal conversion is credited to the last message a contact got before reaching the goal, so it shows which message came last, not which one caused it. Use an A/B split to test that."
          : ""}
      </div>
    </div>
  );
}
