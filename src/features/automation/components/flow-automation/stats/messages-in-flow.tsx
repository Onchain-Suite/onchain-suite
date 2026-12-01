"use client";

export interface MessageRow {
  id: string;
  title: string;
  channel: string;
  counts: {
    sent: number;
    delivered: number;
    opened: number;
    clicked: number;
  } | null;
}

/** Each send step in the flow, with its delivery counts. */
export function MessagesInFlow({
  messageRows,
  hasMessageCounts,
}: {
  messageRows: MessageRow[];
  hasMessageCounts: boolean;
}) {
  return (
    <>
      {/* Messages in this flow */}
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
                <th className="px-6 py-3 text-right">Opened / Viewed</th>
                <th className="px-6 py-3 text-right">Clicked</th>
              </tr>
            </thead>
            <tbody>
              {messageRows.length > 0 ? (
                messageRows.map((m) => (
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
                      {m.counts ? m.counts.opened.toLocaleString() : "-"}
                    </td>
                    <td className="px-6 py-4 text-right tabular-nums text-foreground">
                      {m.counts ? m.counts.clicked.toLocaleString() : "-"}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={4}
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
          {hasMessageCounts
            ? " Opens and clicks are counted once per recipient; in-app read receipts aren't tracked yet."
            : " Per-message delivery counts appear here once a message has sent."}
        </div>
      </div>
    </>
  );
}
