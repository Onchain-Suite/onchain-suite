import { formatDateTime, formatRelativeTime } from "@/lib/date";

import { NoValue } from "@/features/automation/components/no-value";
import type { EntryGroupBy } from "@/features/automation/contracts/stats";
import { EMAIL_KIND_LABELS } from "@/features/automation/utils/entry-filters";
import type { EntryRow } from "@/features/automation/utils/entry-rows";

/** Unknown revenue is not $0 (the backend sends null when it cannot value it). */
const formatRevenue = (value: number | null) =>
  value === null ? <NoValue /> : `$${value.toLocaleString()}`;

/** Absolute date and time in the viewer's locale; "how long ago" on hover. */
function When({ iso }: { iso: string | null }) {
  if (!iso) return <NoValue className="text-muted-foreground" />;
  return (
    <time
      dateTime={iso}
      title={formatRelativeTime(iso)}
      className="whitespace-nowrap"
    >
      {formatDateTime(iso)}
    </time>
  );
}

function KindChip({ kind }: { kind: EntryRow["emailKind"] }) {
  if (!kind) return <NoValue className="text-muted-foreground" />;
  return (
    <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
      {EMAIL_KIND_LABELS[kind]}
    </span>
  );
}

function OutcomePill({ outcome }: { outcome: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
        outcome === "converted" || outcome === "completed"
          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          : outcome === "exited"
            ? "bg-muted text-muted-foreground"
            : "bg-primary/10 text-primary"
      }`}
    >
      {outcome}
    </span>
  );
}

function MatchedEvent({ event }: { event: EntryRow["matchedEvent"] }) {
  if (!event) return <NoValue className="text-muted-foreground" />;
  return (
    <div className="min-w-0">
      <p className="truncate text-foreground">{event.name}</p>
      {event.occurredAt ? (
        <p className="text-xs text-muted-foreground">
          <When iso={event.occurredAt} />
        </p>
      ) : null}
    </div>
  );
}

const TH = "px-3 py-2 text-left text-xs font-medium text-muted-foreground";
const TD = "px-3 py-2.5 align-top";

/**
 * Entries, one row per enrolment or one per person. The person view swaps
 * the single enrolment date for first and last enrolment plus a count, and
 * drops path and outcome, which belong to a single enrolment.
 */
export function EntriesTable({
  rows,
  groupBy,
  showMatchedEvent,
}: {
  rows: EntryRow[];
  groupBy: EntryGroupBy;
  /** Only meaningful while a "did event" filter is on. */
  showMatchedEvent: boolean;
}) {
  const byPerson = groupBy === "contact";
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="border-b border-border">
          <tr>
            <th scope="col" className={TH}>
              Contact
            </th>
            <th scope="col" className={TH}>
              Email type
            </th>
            {byPerson ? (
              <>
                <th scope="col" className={TH}>
                  First enrolled
                </th>
                <th scope="col" className={TH}>
                  Last enrolled
                </th>
                <th scope="col" className={`${TH} text-right`}>
                  Enrolments
                </th>
              </>
            ) : (
              <>
                <th scope="col" className={TH}>
                  Enrolled
                </th>
                <th scope="col" className={TH}>
                  Path
                </th>
                <th scope="col" className={TH}>
                  Outcome
                </th>
              </>
            )}
            {showMatchedEvent ? (
              <th scope="col" className={TH}>
                Did event
              </th>
            ) : null}
            <th scope="col" className={`${TH} text-right`}>
              Revenue
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={row.id}>
              <td className={TD}>
                <p className="max-w-[220px] truncate font-medium text-foreground">
                  {row.wallet}
                </p>
                {row.email !== "-" ? (
                  <p className="max-w-[220px] truncate text-xs text-muted-foreground">
                    {row.email}
                  </p>
                ) : null}
              </td>
              <td className={TD}>
                <KindChip kind={row.emailKind} />
              </td>
              {byPerson ? (
                <>
                  <td className={TD}>
                    <When iso={row.firstEnrolledAt ?? row.enrolledAt} />
                  </td>
                  <td className={TD}>
                    <When iso={row.lastEnrolledAt ?? row.enrolledAt} />
                  </td>
                  <td className={`${TD} text-right tabular-nums`}>
                    {row.enrolments === null ? (
                      <NoValue />
                    ) : (
                      row.enrolments.toLocaleString()
                    )}
                  </td>
                </>
              ) : (
                <>
                  <td className={TD}>
                    <When iso={row.enrolledAt} />
                  </td>
                  <td className={`${TD} max-w-[180px] truncate`}>{row.path}</td>
                  <td className={TD}>
                    <OutcomePill outcome={row.outcome} />
                  </td>
                </>
              )}
              {showMatchedEvent ? (
                <td className={TD}>
                  <MatchedEvent event={row.matchedEvent} />
                </td>
              ) : null}
              <td className={`${TD} text-right tabular-nums`}>
                {formatRevenue(row.revenue)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
