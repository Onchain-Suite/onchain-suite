/*
 * Push-source delivery status. Types only (CLAUDE.md Section 15.2). Contract
 * agreed 2026-12-11, built in parallel; until it is deployed the GET 404s
 * and the push cards and dialog show what they always did.
 * Session auth with `x-org-id`, `{ success, data }`.
 */

/**
 * The backend's name for a push source: the path segment of its ingest URL.
 * `webhook` is the catalog's `webhook-in`; the indexer is not reported here
 * (its per-workspace URLs carry their own counts).
 */
export type PushSourceKey =
  | "webhook"
  | "zapier"
  | "make"
  | "n8n"
  | "mixpanel"
  | "amplitude"
  | "segment"
  | "posthog"
  | "rudderstack"
  | "spindl";

/**
 * `GET /organization/integrations/push-sources/status` answers a list of
 * these, one per source that has had a request. A source with none is left
 * out, so an empty list means nothing has arrived anywhere.
 */
export interface PushSourceStatus {
  source: PushSourceKey;
  /** ISO time of the last live-key request, or null if only test keys sent. */
  lastDeliveryAt: string | null;
  /** Live-key requests since the first. */
  deliveryCount: number;
  /** Events in the last live request, and how many were stored or dropped.
   *  An event with no identity (wallet, email or user id) is skipped. */
  lastReceived: number;
  lastAccepted: number;
  lastSkipped: number;
  /** ISO time of the last sk_test_ request. Test keys dry-run: nothing is
   *  stored and no Loop starts, so these never count as connected. */
  lastTestAt: string | null;
  lastTestReceived: number;
  lastTestAccepted: number;
  lastTestSkipped: number;
}
