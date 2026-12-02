import type { EmailSummary } from "../contracts/emails";

/* Today's numbers for the Overview tab, counted from one page of the log. */

/**
 * How many of today's emails the Overview reads. The log has no summary
 * endpoint yet, so the counts come from one page of `GET /emails` (the API
 * caps a page at 100). Past that the tiles say they are partial.
 */
export const OVERVIEW_SAMPLE = 100;

export const overviewKeys = {
  today: (orgId: string | null, since: string) =>
    ["emails-api", "log", orgId, "overview", since] as const,
};

/** Midnight in the viewer's timezone, as the instant `created_after` takes. */
export function startOfLocalDay(now: Date = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export interface TodaySummary {
  /** Emails accepted today (live), each with one or more recipients. */
  emails: number;
  recipients: number;
  /** Every recipient settled as delivered. */
  delivered: number;
  /** At least one recipient bounced, complained or failed. */
  problems: number;
  /** Not yet settled: queued, sending or sent. */
  inFlight: number;
  scheduled: number;
  canceled: number;
  /** Test-key emails today. They send nothing, so they are kept apart. */
  test: number;
  /** True when today has more emails than were read. */
  partial: boolean;
}

const IN_FLIGHT = new Set(["queued", "sending", "sent"]);
const PROBLEM = new Set(["failed", "partially_failed"]);

/**
 * Count one page of today's log. Live and test are separate: a test key's
 * mail never reaches a provider, so it must not inflate "delivered". Email
 * level only: an email whose recipients partly bounced counts once, as a
 * problem, not once per recipient.
 */
export function summarizeToday(
  emails: EmailSummary[],
  hasMore: boolean
): TodaySummary {
  const s: TodaySummary = {
    emails: 0,
    recipients: 0,
    delivered: 0,
    problems: 0,
    inFlight: 0,
    scheduled: 0,
    canceled: 0,
    test: 0,
    partial: hasMore,
  };
  for (const e of emails) {
    if (e.environment === "test") {
      s.test += 1;
      continue;
    }
    s.emails += 1;
    s.recipients += e.recipient_count;
    if (e.status === "delivered") s.delivered += 1;
    else if (PROBLEM.has(e.status)) s.problems += 1;
    else if (IN_FLIGHT.has(e.status)) s.inFlight += 1;
    else if (e.status === "scheduled") s.scheduled += 1;
    else if (e.status === "canceled") s.canceled += 1;
  }
  return s;
}

/** "82%" of settled emails delivered, or null before anything has settled. */
export function deliveredShare(s: TodaySummary): string | null {
  const settled = s.delivered + s.problems;
  if (settled === 0) return null;
  return `${Math.round((s.delivered / settled) * 100)}%`;
}

/** The sentence under the Overview title. */
export function overviewAnswer(s: TodaySummary): string {
  if (s.emails === 0 && s.test === 0)
    return "No emails sent through the API today.";
  const live =
    s.emails === 0
      ? "No live emails today"
      : `${s.partial ? "At least " : ""}${s.emails.toLocaleString("en-US")} live ${s.emails === 1 ? "email" : "emails"} today`;
  const test =
    s.test > 0
      ? `, plus ${s.test.toLocaleString("en-US")} with a test key`
      : "";
  return `${live}${test}.`;
}
