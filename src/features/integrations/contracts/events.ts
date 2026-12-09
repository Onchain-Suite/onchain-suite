/*
 * Product-events catalog contracts (`GET /events/catalog`). Types only
 * (CLAUDE.md Section 15.2).
 */

/** One product event in the catalog, with how often it was seen. */
export interface EventsCatalogEntry {
  event: string;
  /** Total for the environment asked for. */
  count: number;
  /** Split by key (backend #1146); absent on an older backend. */
  liveCount?: number;
  testCount?: number;
  /** True when the name has ONLY been sent with an `sk_test_` key. */
  test?: boolean;
}

/** `?environment=` on the catalog: whose events to count. `live` (the
 *  default) is what Loop builders offer; `all` includes test events, flagged. */
export type CatalogEnvironment = "live" | "test" | "all";

/** `GET /events/catalog`: product events seen in the last 30 days, by count,
 *  at most 200. Live-only unless `?environment=` says otherwise. */
export interface EventsCatalog {
  events: EventsCatalogEntry[];
  windowDays: number;
}
