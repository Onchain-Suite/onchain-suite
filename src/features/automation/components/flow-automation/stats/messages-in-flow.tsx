"use client";

import { InformationCircleIcon } from "@heroicons/react/24/outline";

import { NoValue } from "@/features/automation/components/no-value";
import {
  clicksOf,
  type MessageRow,
  opensNoteOf,
} from "@/features/automation/utils/message-stats";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/shared/components/ui/tooltip";

const OPENS_EXPLANATION =
  "Apple Mail Privacy Protection and image proxies open mail by themselves, read or not, so opens mostly measure how many recipients use Apple Mail. Rank messages by clicks or goal conversions instead.";

function OpenedCell({ row }: { row: MessageRow }) {
  const c = row.counts;
  if (!c?.engagementAvailable) return <NoValue />;
  if (c.opensEstimate) {
    return (
      <span className="flex flex-col items-end">
        <span>
          {c.opensEstimate.low.toLocaleString()}-
          {c.opensEstimate.high.toLocaleString()}
        </span>
        <span className="text-xs">estimate</span>
      </span>
    );
  }
  return <>{c.opened.toLocaleString()}</>;
}

function OpensHeader({
  note,
  unreliable,
}: {
  note: string | null;
  unreliable: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex cursor-help items-center gap-1">
          Opened / Viewed
          {unreliable ? (
            <span className="normal-case tracking-normal">(unreliable)</span>
          ) : null}
          <InformationCircleIcon aria-hidden="true" className="h-3.5 w-3.5" />
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs normal-case tracking-normal">
        {note ? `${note} ` : ""}
        {OPENS_EXPLANATION}
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * The automation Stats tab's per-message table. Clicks and goal conversions
 * come first; opens sit last and muted, marked unreliable, because Apple
 * Mail Privacy Protection and image proxies open mail by themselves. An
 * older backend without the v2.5 fields shows the plain counts it always did.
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
  const showGoal =
    hasGoal || rows.some((r) => (r.counts?.goalConversions ?? 0) > 0);
  const opensUnreliable = rows.some((r) => r.counts?.opensUnreliable);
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
                <OpensHeader
                  note={opensNoteOf(rows)}
                  unreliable={opensUnreliable}
                />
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
                    {m.counts ? m.counts.sent.toLocaleString() : <NoValue />}
                  </td>
                  <td className="px-6 py-4 text-right tabular-nums text-foreground">
                    {m.counts?.engagementAvailable ? (
                      clicksOf(m.counts).toLocaleString()
                    ) : (
                      <NoValue />
                    )}
                  </td>
                  {showGoal ? (
                    <td className="px-6 py-4 text-right tabular-nums text-foreground">
                      {typeof m.counts?.goalConversions === "number" ? (
                        m.counts.goalConversions.toLocaleString()
                      ) : (
                        <NoValue />
                      )}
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
          ? " Opens, in-app views and clicks are counted once per recipient. A step shows - where its engagement is not tracked."
          : " Per-message delivery counts appear here once a message has sent."}
        {showGoal
          ? " A goal conversion is credited to the last message a contact got before reaching the goal, so it shows which message came last, not which one caused it. Use an A/B split to test that."
          : ""}
      </div>
    </div>
  );
}
