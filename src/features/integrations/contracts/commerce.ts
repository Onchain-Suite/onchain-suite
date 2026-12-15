/**
 * Commerce stores, Shopify and WooCommerce: mirrors onchain-backend
 * `integrations/commerce/contracts/commerce.contract.ts` and the "Commerce
 * stores" section of `integrations/API.md` (staging, 2026-12-15). Types only.
 *
 * Routes, all on the active workspace (`x-org-id`); writes are OWNER/ADMIN:
 *   GET  /organization/integrations/commerce/:provider/status    -> CommerceStatus
 *   GET  /organization/integrations/commerce/:provider/settings  -> CommerceSettingsState
 *   PUT  /organization/integrations/commerce/:provider/settings  CommerceSettings -> CommerceSettingsState
 *   POST /organization/integrations/commerce/:provider/sync      -> 202 CommerceSyncStarted, 409 COMMERCE_SYNC_RUNNING | COMMERCE_SYNC_PAUSED
 *   POST /organization/integrations/commerce/:provider/pause     -> 200 CommerceStatus
 *   POST /organization/integrations/commerce/:provider/resume    -> 202 CommerceStatus
 *   POST /organization/integrations/shopify/connect      { shop }     -> CommerceAuthorizeResponse
 *   POST /organization/integrations/woocommerce/connect  { storeUrl } -> CommerceAuthorizeResponse
 *   POST /organization/integrations/woocommerce/keys     WooKeysBody  -> CommerceStatus
 * The WooCommerce consent declaration is the Migrate one:
 *   POST /organization/integrations/runs/woocommerce { consent }
 * Disconnect is `DELETE /organization/connections/:provider`.
 *
 * Pause and resume landed on backend staging on 2026-12-15. A server that
 * predates them answers 404 and sends no `paused`, and the UI offers no Pause.
 */

export type CommerceProvider = "shopify" | "woocommerce";

export interface CommerceStoreInfo {
  /** Shopify `acme.myshopify.com`; WooCommerce the site host. */
  domain: string;
  name: string | null;
  /** ISO 4217, from the store. */
  currency: string | null;
}

/** idle: never synced. backfilling: a run is queued or running. live: the
 *  last run finished and webhooks keep it current. error: the last run
 *  failed. paused: the workspace paused it; nothing arrives until resumed. */
export type CommerceSyncState =
  "idle" | "backfilling" | "live" | "error" | "paused";

export interface CommerceSyncStatus {
  state: CommerceSyncState;
  /** Customer events ingested by syncs and webhooks, not distinct contacts. */
  customers: number;
  /** Orders ingested by syncs and webhooks. */
  orders: number;
  startedAt: string | null;
  finishedAt: string | null;
  /** Last webhook or sync event received from the store. */
  lastEventAt: string | null;
  /** The last run's or registration's error, safe to show. */
  error: string | null;
}

export type CommerceWebhooksState = "active" | "missing" | "error";

export interface CommerceStatus {
  /** A verified credential is saved for this workspace. */
  connected: boolean;
  store: CommerceStoreInfo | null;
  sync: CommerceSyncStatus;
  webhooks: CommerceWebhooksState;
  /** WooCommerce until the owner declares how customers opted in; until
   *  then its contacts are held, not mailable. Shopify: always false. */
  needsConsentDeclaration: boolean;
  /** Paused by the workspace (2026-12-15). Store webhooks are dropped and no
   *  sync runs; opt-outs still apply (a Shopify unsubscribe still
   *  suppresses); resume catches up as history (no Loop starts); reconnecting
   *  lifts it. Always sent by the current backend; optional here only so a
   *  server that predates pause reads as "no Pause". */
  paused?: boolean;
  pausedAt?: string | null;
}

export type CommerceOrdersSince = "30d" | "90d" | "365d" | "all";

/** The `PUT .../settings` body. Defaults: null, [], "90d", false. */
export interface CommerceSettings {
  /** A list in this workspace every imported customer joins, or null. */
  listId: string | null;
  /** Up to 20 tags, 64 characters each, no commas. */
  tags: string[];
  /** How far back the sync reads orders. Shopify reads past 60 days only
   *  with the `read_all_orders` scope. */
  ordersSince: CommerceOrdersSince;
  /** Shopify only: also import customers with no email marketing consent,
   *  held as not mailable. Always false for WooCommerce. */
  importNonSubscribed: boolean;
}

export interface CommerceSettingsState extends CommerceSettings {
  /** False while the defaults are in force. */
  saved: boolean;
  updatedAt: string | null;
}

export interface CommerceAuthorizeResponse {
  /** Shopify's consent screen, or the store's `/wc-auth/v1/authorize`. */
  authorizeUrl: string;
}

export interface CommerceSyncStarted {
  started: true;
}

/** Read/Write keys from WooCommerce → Settings → Advanced → REST API. */
export interface WooKeysBody {
  storeUrl: string;
  consumerKey: string;
  consumerSecret: string;
}

/** The `code` in a 400/409 body. */
export type CommerceErrorCode =
  | "SHOPIFY_INVALID_SHOP"
  | "SHOPIFY_NOT_CONFIGURED"
  | "SHOPIFY_SHOP_IN_USE"
  | "WOOCOMMERCE_INVALID_URL"
  | "WOOCOMMERCE_NOT_FOUND"
  | "WOOCOMMERCE_REST_DISABLED"
  | "WOOCOMMERCE_PERMALINKS"
  | "WOOCOMMERCE_INVALID_KEYS"
  | "WOOCOMMERCE_READ_ONLY_KEYS"
  | "WOOCOMMERCE_UNREACHABLE"
  | "WOOCOMMERCE_INVALID_STATE"
  | "COMMERCE_UNKNOWN_PROVIDER"
  | "COMMERCE_NOT_CONNECTED"
  | "COMMERCE_INVALID_SETTINGS"
  | "COMMERCE_SYNC_RUNNING"
  | "COMMERCE_SYNC_PAUSED"
  | "COMMERCE_SYNC_UNAVAILABLE";
