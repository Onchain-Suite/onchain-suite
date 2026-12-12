/** The email kinds the classifier assigns (`EmailKindCounts` minus `total`). */
export type EmailKind =
  | "company"
  | "personal"
  | "disposable"
  | "wallet_placeholder"
  | "invalid"
  | "unknown";

/** `eventScope`: only events after the contact enrolled, or ever. */
export type EntryEventScope = "after_entry" | "any";

/** `groupBy`: one row per enrolment, or one row per contact. */
export type EntryGroupBy = "entry" | "contact";

/**
 * Query for `GET /automations/:id/stats/entries` (onchain-backend, entry
 * filters, 2026-12-04). Every filter is optional; an older backend ignores
 * them all and returns unfiltered entries without `meta.filters`.
 */
export interface EntryListQuery {
  page?: number;
  limit?: number;
  sort?: string;
  /** Comma list of `EmailKind`. */
  emailKind?: string;
  /** Contacts who did this event. */
  event?: string;
  eventScope?: EntryEventScope;
  /** ISO; enrolments with createdAt in [from, to). */
  from?: string;
  to?: string;
  groupBy?: EntryGroupBy;
}

/** One item of `/stats/entries`. Fields after `path` are absent on prod today. */
export interface EntryListItem {
  id: string;
  wallet: string | null;
  email: string | null;
  /** Alias of `enrolledAt`, kept for older readers. */
  timestamp: string;
  outcome: string;
  /** Null when the conversion could not be valued. */
  revenue: number | null;
  path: string;
  enrolledAt?: string;
  contactId?: string | null;
  emailKind?: EmailKind | null;
  matchedEvent?: { name: string; occurredAt: string } | null;
  /** `groupBy=contact` only. */
  firstEnrolledAt?: string;
  lastEnrolledAt?: string;
  enrolments?: number;
}

export interface EntryListMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  /** The filters the backend parsed and applied. Absent on an older backend. */
  filters?: Record<string, unknown>;
}

/**
 * `GET /automations/:id/stats/entry-facets?from&to`: counts to label the
 * filter controls with. 404 on an older backend.
 */
export interface EntryFacets {
  emailKinds: Record<EmailKind, number>;
  /** Event names seen on enrolled contacts, with distinct contacts each. */
  events: { name: string; contacts: number }[];
  window: { from: string | null; to: string | null };
}
