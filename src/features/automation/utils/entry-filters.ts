/**
 * The entries-table filter state and its two encodings: the page URL (so a
 * filtered view can be shared as a link) and the `/stats/entries` query.
 * Pure, so the round trip can be tested without rendering anything.
 */
import type {
  EmailKind,
  EntryEventScope,
  EntryGroupBy,
  EntryListQuery,
} from "@/features/automation/contracts/stats";

/** Classifier order: the two kinds people ask about first. */
export const EMAIL_KINDS: readonly EmailKind[] = [
  "company",
  "personal",
  "disposable",
  "wallet_placeholder",
  "invalid",
  "unknown",
];

export const EMAIL_KIND_LABELS: Record<EmailKind, string> = {
  company: "Company",
  personal: "Personal",
  disposable: "Disposable",
  wallet_placeholder: "Wallet only",
  invalid: "Invalid",
  unknown: "Unknown",
};

export const isEmailKind = (value: unknown): value is EmailKind =>
  typeof value === "string" &&
  (EMAIL_KINDS as readonly string[]).includes(value);

export interface EntryFilters {
  /** Selected kinds in `EMAIL_KINDS` order; empty means every kind. */
  emailKinds: EmailKind[];
  /** Contacts who did this event; null means no event filter. */
  event: string | null;
  eventScope: EntryEventScope;
  /** ISO instants, enrolments with createdAt in [from, to). */
  from: string | null;
  to: string | null;
  /** A view mode rather than a filter: clearing filters keeps it. */
  groupBy: EntryGroupBy;
}

export const EMPTY_ENTRY_FILTERS: EntryFilters = {
  emailKinds: [],
  event: null,
  eventScope: "after_entry",
  from: null,
  to: null,
  groupBy: "entry",
};

/** The URL keys this state owns; every other search param is left alone. */
export const ENTRY_FILTER_PARAMS = [
  "emailKind",
  "event",
  "eventScope",
  "from",
  "to",
  "groupBy",
] as const;

interface ParamReader {
  get(name: string): string | null;
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** An `app_events` name as `/stats/entries` accepts it (onchain-backend #1115). */
const EVENT_NAME = /^[a-z0-9_.:-]{1,64}$/;

/**
 * An ISO instant from a URL value. A bare `YYYY-MM-DD` is that UTC day's
 * midnight, which is how the chart's day buckets are keyed.
 */
const readInstant = (raw: string | null): string | null => {
  const value = raw?.trim();
  if (!value) return null;
  const date = new Date(DATE_ONLY.test(value) ? `${value}T00:00:00Z` : value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

/** UTC midnights are written as `YYYY-MM-DD` so a shared link stays readable. */
const writeInstant = (iso: string): string =>
  iso.endsWith("T00:00:00.000Z") ? iso.slice(0, 10) : iso;

/**
 * Filters from the page's search params. Anything unrecognised is dropped
 * rather than sent: a hand-edited link must not produce a 400.
 */
export const readEntryFilters = (params: ParamReader): EntryFilters => {
  const kinds = new Set(
    (params.get("emailKind") ?? "")
      .split(",")
      .map((k) => k.trim())
      .filter(isEmailKind)
  );
  // Event names are stored lower-cased and the backend 400s anything outside
  // EVENT_NAME, so a hand-edited link is normalised or dropped, never sent.
  const eventRaw = params.get("event")?.trim().toLowerCase() ?? "";
  const event = EVENT_NAME.test(eventRaw) ? eventRaw : null;
  let from = readInstant(params.get("from"));
  let to = readInstant(params.get("to"));
  if (from && to && from >= to) {
    // An empty or inverted window would match no one, which reads as "no
    // entries" rather than "bad link". Drop it.
    from = null;
    to = null;
  }
  return {
    emailKinds: EMAIL_KINDS.filter((k) => kinds.has(k)),
    event,
    eventScope: params.get("eventScope") === "any" ? "any" : "after_entry",
    from,
    to,
    groupBy: params.get("groupBy") === "contact" ? "contact" : "entry",
  };
};

/**
 * `base` with this state's keys rewritten. Defaults are omitted, so an
 * unfiltered view has a clean URL.
 */
export const writeEntryFilters = (
  filters: EntryFilters,
  base: string | URLSearchParams = ""
): URLSearchParams => {
  const next = new URLSearchParams(base);
  for (const key of ENTRY_FILTER_PARAMS) next.delete(key);
  if (filters.emailKinds.length > 0) {
    next.set("emailKind", filters.emailKinds.join(","));
  }
  if (filters.event) {
    next.set("event", filters.event);
    // Scope means nothing without an event.
    if (filters.eventScope === "any") next.set("eventScope", "any");
  }
  if (filters.from) next.set("from", writeInstant(filters.from));
  if (filters.to) next.set("to", writeInstant(filters.to));
  if (filters.groupBy === "contact") next.set("groupBy", "contact");
  return next;
};

/** The `/stats/entries` query for one page of the filtered list. */
export const toEntryListQuery = (
  filters: EntryFilters,
  page: number,
  limit: number
): EntryListQuery => {
  const query: EntryListQuery = { page, limit };
  if (filters.emailKinds.length > 0) {
    query.emailKind = filters.emailKinds.join(",");
  }
  if (filters.event) {
    query.event = filters.event;
    query.eventScope = filters.eventScope;
  }
  if (filters.from) query.from = filters.from;
  if (filters.to) query.to = filters.to;
  if (filters.groupBy === "contact") query.groupBy = "contact";
  return query;
};

/** Anything that narrows the list (the person/enrolment toggle does not). */
export const hasActiveEntryFilters = (filters: EntryFilters): boolean =>
  filters.emailKinds.length > 0 ||
  filters.event !== null ||
  filters.from !== null ||
  filters.to !== null;

/** Every filter cleared, the view mode kept. */
export const clearEntryFilters = (filters: EntryFilters): EntryFilters => ({
  ...EMPTY_ENTRY_FILTERS,
  groupBy: filters.groupBy,
});

/** Toggle one email-kind chip, keeping `EMAIL_KINDS` order. */
export const toggleEmailKind = (
  filters: EntryFilters,
  kind: EmailKind
): EntryFilters => {
  const selected = new Set(filters.emailKinds);
  if (selected.has(kind)) selected.delete(kind);
  else selected.add(kind);
  return {
    ...filters,
    emailKinds: EMAIL_KINDS.filter((k) => selected.has(k)),
  };
};

/**
 * A shared link to a filtered view should land on the Stats tab, not the
 * canvas, or the recipient never sees what was shared.
 */
export const hasEntryFilterParams = (params: ParamReader | null): boolean =>
  params !== null && ENTRY_FILTER_PARAMS.some((key) => params.get(key));
