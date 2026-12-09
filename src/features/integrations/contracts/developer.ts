/*
 * Wire contracts for the Developer API family (`/developer/*`): server-side
 * secret keys and outbound webhook endpoints. Mirrors docs/backend.md
 * 5124-5270 and notes/product/developer-credentials-reference.md. Types only.
 */

export type KeyEnvironment = "live" | "test";
/**
 * `send_only`: may send (POST /emails, /emails/batch, /emails/otp) and nothing
 * else, for servers, CI and agents. The backend refuses it on every read.
 */
export type KeyScope = "read_write" | "read_only" | "send_only";
export type KeyStatus = "active" | "expiring" | "revoked";

/** A secret key as returned by list/create/roll (masked apart from `prefix`). */
export interface DeveloperKey {
  id: string;
  name: string;
  /** Masked leading segment shown after creation, e.g. `sk_live_a1b2…`. */
  prefix: string;
  environment: KeyEnvironment;
  scope: KeyScope;
  status: KeyStatus;
  /** Stamped on every successful call - null means the key was never used. */
  lastUsedAt: string | null;
  /**
   * Expiry INSTANT, not a boolean. A rolled key carries a future value and is
   * still accepting traffic until then. Never gate row state on this - use
   * `status`. Kept so the UI can surface the deadline.
   */
  revokedAt: string | null;
  createdAt: string | null;
}

export interface CreateKeyInput {
  environment: KeyEnvironment;
  name?: string;
  scope?: KeyScope;
}

/** Create/roll response: the row plus the full `token`, returned once. */
export interface DeveloperKeyWithToken extends DeveloperKey {
  token: string;
  /** Roll only: the key being retired and when it stops working. */
  replaced?: { id: string; expiresAt: string | null };
}

export interface RollKeyInput {
  /** 0 kills the outgoing key now (leak); 24-168 keeps it working (rotation). */
  expireInHours: number;
}

export type WebhookStatus = "active" | "paused" | "failing";

export interface WebhookEndpoint {
  id: string;
  url: string;
  events: string[];
  status: WebhookStatus;
  /** Masked signing secret, e.g. `whsec_••••1234`. */
  secretHint: string | null;
  lastDeliveryAt: string | null;
  /**
   * The HTTP status the endpoint last answered with. A NUMBER on the wire, and
   * null both before the first delivery and when the last attempt never got an
   * answer (a timeout or a refused connection).
   */
  lastDeliveryStatus: number | null;
  failureCount: number;
  createdAt: string | null;
}

export interface CreateWebhookInput {
  url: string;
  events: string[];
}

/** Create response: the row plus the full `whsec_…` secret, returned once. */
export interface WebhookEndpointWithSecret extends WebhookEndpoint {
  secret: string;
}

export interface UpdateWebhookInput {
  status?: WebhookStatus;
  events?: string[];
}

/**
 * `POST /developer/webhooks/{id}/test`: how the endpoint answered the ping.
 * Since 2026-12-09 (backend #1142) a failed test is a 200 carrying
 * `{ ok: false, status, error }`, not a 500.
 */
export interface WebhookTestResult {
  ok: boolean;
  /** The endpoint's HTTP status. `0` means it never answered (timeout,
   * unreachable, or a private address that is never called). */
  status: number;
  /** Why the test failed, said for a person. Absent when `ok`. */
  error?: string;
}

/*
 * Webhook delivery log (backend onchain-backend feat/webhook-deliveries,
 * 2026-12-10): one row per delivery ATTEMPT, kept 14 days.
 */

/** Why an attempt was made. `event` covers a real emit and its retries. */
export type DeliveryTrigger = "event" | "test" | "replay";

/** `GET /developer/webhooks/{id}/deliveries?outcome=` filter. */
export type DeliveryOutcome = "succeeded" | "failed";

/** One delivery attempt to an endpoint. */
export interface WebhookDelivery {
  id: string;
  /** The `X-OnChain-Delivery` id: the same on every retry and replay. */
  deliveryId: string;
  event: string;
  trigger: DeliveryTrigger;
  /** 1-based attempt within the retry run of one delivery. */
  attempt: number;
  /** The endpoint answered 2xx or 3xx. */
  ok: boolean;
  /** null: the endpoint never answered (timeout, refused, private address). */
  statusCode: number | null;
  /** null: nothing was sent (the URL was refused before the request). */
  durationMs: number | null;
  /** Why it failed, said for a person. null on success. */
  error: string | null;
  /** The exact JSON body sent. null when the backend did not keep it. */
  request: string | null;
  /** The first 2,000 characters of the endpoint's answer. */
  response: string | null;
  createdAt: string;
}

/** `GET /developer/webhooks/{id}/deliveries`. */
export interface WebhookDeliveryPage {
  deliveries: WebhookDelivery[];
  /** How long attempts are kept, in days. */
  retentionDays: number;
}

/** One endpoint's delivery health over the stats window. */
export interface WebhookEndpointStats {
  endpointId: string;
  /** Every attempt in the window: retries, tests and replays included. */
  attempts: number;
  succeeded: number;
  failed: number;
  /**
   * succeeded / attempts, 0 to 1. null when nothing was attempted: unknown,
   * never shown as 0%.
   */
  successRate: number | null;
  avgDurationMs: number | null;
  lastAttemptAt: string | null;
}

/**
 * `GET /developer/webhooks/stats?hours=`. An endpoint with no attempts in the
 * window is absent, not listed with zeros.
 */
export interface WebhookStats {
  windowHours: number;
  endpoints: WebhookEndpointStats[];
}
