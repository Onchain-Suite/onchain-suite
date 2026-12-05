/**
 * Readers for `/stats/entries` and `/stats/entry-facets`. Prod still runs the
 * backend from before entry filters, so every new field may be missing:
 * a missing count reads as a dash (unknown), never 0, and a missing date reads as
 * no date rather than "Invalid Date".
 */
import { isDateLike } from "@/lib/date";
import { isJsonObject } from "@/lib/utils";

import type {
  EmailKind,
  EmailKindCounts,
  EntryFacets,
} from "@/automation/contracts";
import { formatWindowLabel } from "@/automation/utils/chart-window";
import {
  asNullableNumber,
  asString,
  pickArray,
} from "@/automation/utils/coerce";
import { EMAIL_KINDS, isEmailKind } from "@/automation/utils/entry-filters";

export interface EntryRow {
  id: string;
  wallet: string;
  email: string;
  /** ISO, or null when the backend sent no usable date. */
  enrolledAt: string | null;
  outcome: string;
  /** Null when unknown: render "–", never $0. */
  revenue: number | null;
  path: string;
  emailKind: EmailKind | null;
  matchedEvent: { name: string; occurredAt: string | null } | null;
  /** Person view only; null when the backend did not group. */
  firstEnrolledAt: string | null;
  lastEnrolledAt: string | null;
  enrolments: number | null;
}

const dateOrNull = (value: unknown): string | null =>
  typeof value === "string" && isDateLike(value) ? value : null;

const countOrNull = (value: unknown): number | null =>
  typeof value === "number" && Number.isInteger(value) && value >= 0
    ? value
    : null;

const readMatchedEvent = (raw: unknown): EntryRow["matchedEvent"] => {
  if (!isJsonObject(raw)) return null;
  const name = asString(raw.name).trim();
  if (!name) return null;
  return { name, occurredAt: dateOrNull(raw.occurredAt) };
};

/** One table row from one `/stats/entries` item; null for a non-object. */
export const readEntryRow = (raw: unknown, index = 0): EntryRow | null => {
  if (!isJsonObject(raw)) return null;
  const enrolledAt =
    dateOrNull(raw.enrolledAt) ??
    dateOrNull(raw.timestamp) ??
    dateOrNull(raw.at);
  const id =
    asString(raw.id) ||
    asString(raw.entryId) ||
    asString(raw.contactId) ||
    `row-${index}`;
  return {
    id,
    wallet: asString(raw.wallet) || "-",
    email: asString(raw.email) || "-",
    enrolledAt,
    outcome: asString(raw.outcome ?? raw.status) || "entered",
    revenue: asNullableNumber(raw.revenue),
    path: asString(raw.path) || "-",
    // An explicit null is the backend saying "unknown" (no contact, or an
    // encrypted address never classified): the `unknown` filter returns
    // exactly those rows, so label them the same. A missing field is the
    // older backend, which never classified anything.
    emailKind: isEmailKind(raw.emailKind)
      ? raw.emailKind
      : raw.emailKind === null
        ? "unknown"
        : null,
    matchedEvent: readMatchedEvent(raw.matchedEvent),
    firstEnrolledAt: dateOrNull(raw.firstEnrolledAt),
    lastEnrolledAt: dateOrNull(raw.lastEnrolledAt),
    enrolments: countOrNull(raw.enrolments),
  };
};

export interface EntryPage {
  rows: EntryRow[];
  page: number;
  totalPages: number | null;
  totalItems: number | null;
  /**
   * The backend echoed `meta.filters`, so it understood the filters. False on
   * the older backend, which ignores them and returns every entry.
   */
  filtersApplied: boolean;
  /** `meta.groupBy` echo; null on the older backend. */
  groupedBy: "entry" | "contact" | null;
}

/** One page of `/stats/entries`, whatever envelope it came in. */
export const readEntryPage = (payload: unknown): EntryPage => {
  const rows = pickArray(payload ?? [])
    .map((item, i) => readEntryRow(item, i))
    .filter((row): row is EntryRow => row !== null);
  const meta =
    isJsonObject(payload) && isJsonObject(payload.meta) ? payload.meta : null;
  return {
    rows,
    page: countOrNull(meta?.page) ?? 1,
    totalPages: countOrNull(meta?.totalPages),
    totalItems: countOrNull(meta?.totalItems),
    filtersApplied: meta !== null && isJsonObject(meta.filters),
    groupedBy:
      meta?.groupBy === "entry" || meta?.groupBy === "contact"
        ? meta.groupBy
        : null,
  };
};

export interface FacetsView {
  /** Per kind; null where the count is missing or malformed. */
  emailKinds: Record<EmailKind, number | null>;
  /** True only when every kind has a count (the panel can use them). */
  emailKindsComplete: boolean;
  events: EntryFacets["events"];
}

export const EMPTY_FACETS: FacetsView = {
  emailKinds: {
    company: null,
    personal: null,
    disposable: null,
    wallet_placeholder: null,
    invalid: null,
    unknown: null,
  },
  emailKindsComplete: false,
  events: [],
};

/**
 * `/stats/entry-facets`, field by field: one bad count leaves the others
 * usable, and an unnamed or uncounted event is dropped from the list.
 */
export const readEntryFacets = (payload: unknown): FacetsView => {
  if (!isJsonObject(payload)) return EMPTY_FACETS;
  const kindsRaw = isJsonObject(payload.emailKinds) ? payload.emailKinds : {};
  const emailKinds = { ...EMPTY_FACETS.emailKinds };
  for (const kind of EMAIL_KINDS)
    emailKinds[kind] = countOrNull(kindsRaw[kind]);
  const seen = new Set<string>();
  const events: EntryFacets["events"] = [];
  for (const raw of Array.isArray(payload.events) ? payload.events : []) {
    if (!isJsonObject(raw)) continue;
    const name = asString(raw.name).trim();
    const contacts = countOrNull(raw.contacts);
    if (!name || contacts === null || seen.has(name)) continue;
    seen.add(name);
    events.push({ name, contacts });
  }
  return {
    emailKinds,
    emailKindsComplete: EMAIL_KINDS.every((k) => emailKinds[k] !== null),
    events,
  };
};

/**
 * A facet count for a chip or option, or null when unknown (not zero): the
 * caller renders NoValue, matching EmailKindsPanel.
 */
export const formatFacetCount = (count: number | null): string | null =>
  count === null ? null : count.toLocaleString();

const ALL_TIME_SCOPE =
  "Distinct contacts ever enrolled, each counted once (can be fewer than Entries)";

export interface WindowEmailKindsParams {
  from: string | null;
  to: string | null;
}

export interface WindowEmailKindsResult {
  kinds: EmailKindCounts | null;
  scope: string;
}

/**
 * What the "Contacts by email type" panel shows. With a date window and a
 * full set of facet counts, the contacts enrolled in that window; otherwise
 * the all-time counts, and with a window the scope line says the window
 * could not be applied rather than passing all-time figures off as windowed.
 */
export const windowEmailKinds = (
  window: WindowEmailKindsParams,
  facets: FacetsView,
  allTime: EmailKindCounts | null
): WindowEmailKindsResult => {
  const label = formatWindowLabel(window);
  if (!label) return { kinds: allTime, scope: ALL_TIME_SCOPE };
  if (!facets.emailKindsComplete) {
    return {
      kinds: allTime,
      scope: `All time: email types can't be narrowed to ${label} yet`,
    };
  }
  const counts = {} as Record<EmailKind, number>;
  let total = 0;
  for (const kind of EMAIL_KINDS) {
    counts[kind] = facets.emailKinds[kind] ?? 0;
    total += counts[kind];
  }
  return {
    kinds: { ...counts, total },
    scope: `Distinct contacts enrolled ${label}, each counted once`,
  };
};
