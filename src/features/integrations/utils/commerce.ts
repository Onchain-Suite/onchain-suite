import { isJsonObject } from "@/lib/utils";

import type {
  CommerceOrdersSince,
  CommerceProvider,
  CommerceSettings,
  CommerceSettingsState,
  CommerceStatus,
  CommerceSyncState,
  CommerceWebhooksState,
} from "../contracts";
import { ConnectionsError } from "./connection-errors";

/* Shopify and WooCommerce: input normalising, wire normalising and copy.
 * Pure: no React, no network. */

export const COMMERCE_PROVIDERS: readonly CommerceProvider[] = [
  "shopify",
  "woocommerce",
];

export const isCommerceProvider = (id: string): id is CommerceProvider =>
  (COMMERCE_PROVIDERS as readonly string[]).includes(id);

export const COMMERCE_LABEL: Record<CommerceProvider, string> = {
  shopify: "Shopify",
  woocommerce: "WooCommerce",
};

const SHOP_HOST = /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/;
const SHOP_HANDLE = /^[a-z0-9][a-z0-9-]*$/;

/**
 * A shop as the backend accepts it, `acme.myshopify.com`, from what people
 * paste: `acme`, `acme.myshopify.com`, a full URL, or the admin's
 * `admin.shopify.com/store/acme`. Null when it cannot be one.
 */
export function normalizeShopDomain(input: string): string | null {
  let s = input.trim().toLowerCase();
  if (!s) return null;
  s = s.replace(/^[a-z]+:\/\//, "");
  const admin = /^admin\.shopify\.com\/store\/([a-z0-9][a-z0-9-]*)/.exec(s);
  if (admin) return `${admin[1]}.myshopify.com`;
  s = s.split(/[/?#]/)[0] ?? "";
  if (SHOP_HOST.test(s)) return s;
  if (SHOP_HANDLE.test(s)) return `${s}.myshopify.com`;
  return null;
}

export type StoreUrlResult = { url: string } | { error: string };

/** A WooCommerce store URL: https only (the backend refuses anything else),
 *  `https://` added when no scheme is typed, trailing slash dropped. */
export function normalizeStoreUrl(input: string): StoreUrlResult {
  const raw = input.trim();
  if (!raw) return { error: "Enter your store's address." };
  if (/^http:\/\//i.test(raw)) {
    return { error: "Use the store's https:// address." };
  }
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw)
    ? raw
    : `https://${raw}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return { error: "That isn't a web address." };
  }
  if (url.protocol !== "https:" || !url.hostname.includes(".")) {
    return { error: "That isn't a web address." };
  }
  const path = url.pathname.replace(/\/+$/, "");
  return { url: `https://${url.host}${path}` };
}

/** What a failed connect, sync or save means, per backend code. Null for a
 *  code with no copy of its own: show the server's message then. */
export function commerceErrorMessage(code: string): string | null {
  switch (code) {
    case "SHOPIFY_INVALID_SHOP":
    case "invalid_shop":
      return "That isn't a Shopify store address. Use your store's myshopify.com name, like acme.myshopify.com.";
    case "SHOPIFY_NOT_CONFIGURED":
      return "Connecting Shopify isn't switched on here yet. Nothing was connected.";
    case "SHOPIFY_SHOP_IN_USE":
      return "This Shopify store is already connected to another OnchainSuite workspace. Disconnect it there first, or ask that workspace's owner.";
    case "WOOCOMMERCE_INVALID_URL":
      return "Use the store's public https:// address.";
    case "WOOCOMMERCE_NOT_FOUND":
      return "We couldn't find WooCommerce at that address. Check it's the site where WooCommerce is installed.";
    case "WOOCOMMERCE_REST_DISABLED":
      return "The store's WordPress REST API is turned off. Turn it back on (a security plugin often blocks it), then try again.";
    case "WOOCOMMERCE_PERMALINKS":
      return "The store uses plain permalinks, so its API isn't reachable. In WordPress, choose any other option under Settings → Permalinks, then try again.";
    case "WOOCOMMERCE_INVALID_KEYS":
      return "WooCommerce refused those keys. Check the consumer key and secret, then try again.";
    case "WOOCOMMERCE_READ_ONLY_KEYS":
      return "Those keys are read only. Create keys with Read/Write permission: we need it to add our webhooks.";
    case "WOOCOMMERCE_UNREACHABLE":
      return "The store didn't answer. Check the site is up, then try again.";
    case "WOOCOMMERCE_INVALID_STATE":
      return "The approval expired. Start again.";
    case "COMMERCE_NOT_CONNECTED":
      return "The store isn't connected any more. Connect it again.";
    case "COMMERCE_INVALID_SETTINGS":
      return "Those settings weren't accepted. Check the list still exists and each tag is under 64 characters with no commas.";
    case "COMMERCE_SYNC_RUNNING":
      return "A sync is already running. It carries on in the background.";
    case "COMMERCE_SYNC_PAUSED":
      return "The sync is paused. Resume it first.";
    case "COMMERCE_SYNC_UNAVAILABLE":
      return "Syncing isn't available on this server right now. Try again later.";
    default:
      return null;
  }
}

const num = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
const strOrNull = (v: unknown) =>
  typeof v === "string" && v.trim() ? v : null;

const SYNC_STATES: readonly CommerceSyncState[] = [
  "idle",
  "backfilling",
  "live",
  "error",
  "paused",
];
const WEBHOOK_STATES: readonly CommerceWebhooksState[] = [
  "active",
  "missing",
  "error",
];

/** The status body, defensively: anything missing reads as not connected,
 *  never synced. `paused` stays absent when the server sent none (no pause
 *  on that server). */
export function toCommerceStatus(raw: unknown): CommerceStatus {
  const r = isJsonObject(raw) ? raw : {};
  const store = isJsonObject(r.store) ? r.store : null;
  const sync = isJsonObject(r.sync) ? r.sync : {};
  const supportsPause = typeof r.paused === "boolean";
  const paused = r.paused === true || sync.state === "paused";
  const state = SYNC_STATES.find((s) => s === sync.state) ?? "idle";
  return {
    connected: r.connected === true,
    store:
      store && typeof store.domain === "string"
        ? {
            domain: store.domain,
            name: strOrNull(store.name),
            currency: strOrNull(store.currency),
          }
        : null,
    sync: {
      state: paused ? "paused" : state,
      customers: num(sync.customers),
      orders: num(sync.orders),
      startedAt: strOrNull(sync.startedAt),
      finishedAt: strOrNull(sync.finishedAt),
      lastEventAt: strOrNull(sync.lastEventAt),
      error: strOrNull(sync.error),
    },
    webhooks: WEBHOOK_STATES.find((s) => s === r.webhooks) ?? "missing",
    needsConsentDeclaration: r.needsConsentDeclaration === true,
    ...(supportsPause || paused
      ? { paused, pausedAt: strOrNull(r.pausedAt) }
      : {}),
  };
}

/** This server can pause the sync: its status says whether it is paused. */
export const supportsPause = (s: CommerceStatus): boolean =>
  typeof s.paused === "boolean";

/** A failed commerce call as copy: ours for a known code, else the
 *  server's own message. */
export function commerceErrorText(e: unknown): string {
  if (e instanceof ConnectionsError) {
    return commerceErrorMessage(e.code) ?? e.message;
  }
  return e instanceof Error ? e.message : "Something went wrong.";
}

export const ORDERS_SINCE: readonly {
  value: CommerceOrdersSince;
  label: string;
}[] = [
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "365d", label: "Last 12 months" },
  { value: "all", label: "All orders" },
];

const isOrdersSince = (v: unknown): v is CommerceOrdersSince =>
  ORDERS_SINCE.some((o) => o.value === v);

/** The settings body, with the backend's defaults for anything missing. */
export function toCommerceSettings(raw: unknown): CommerceSettingsState {
  const r = isJsonObject(raw) ? raw : {};
  return {
    listId: strOrNull(r.listId),
    tags: Array.isArray(r.tags)
      ? r.tags.filter((t): t is string => typeof t === "string")
      : [],
    ordersSince: isOrdersSince(r.ordersSince) ? r.ordersSince : "90d",
    importNonSubscribed: r.importNonSubscribed === true,
    saved: r.saved === true,
    updatedAt: strOrNull(r.updatedAt),
  };
}

/** The PUT body: only the four fields, WooCommerce never importing the
 *  non-subscribed (the backend ignores it there). */
export function toCommerceSettingsBody(
  provider: CommerceProvider,
  s: CommerceSettings
): CommerceSettings {
  return {
    listId: s.listId,
    tags: s.tags,
    ordersSince: s.ordersSince,
    importNonSubscribed: provider === "shopify" && s.importNonSubscribed,
  };
}

/** Why the tags cannot be saved, or null (backend limits, 2026-12-15). */
export function tagsError(tags: readonly string[]): string | null {
  if (tags.length > 20) return "Up to 20 tags.";
  if (tags.some((t) => t.length > 64))
    return "Keep each tag under 64 characters.";
  return null;
}

export const SYNC_STATE_LABEL: Record<CommerceSyncState, string> = {
  idle: "Not synced yet",
  backfilling: "Syncing",
  live: "Live",
  error: "Sync failed",
  paused: "Paused",
};

/**
 * What a pause does, from the backend contract (2026-12-15): store updates
 * are dropped, opt-outs still apply (Shopify unsubscribes still suppress),
 * resume catches up as history so no Loop starts, and reconnecting the store
 * lifts the pause.
 */
export function pausedNote(provider: CommerceProvider): string[] {
  const label = COMMERCE_LABEL[provider];
  return [
    `New customers and orders from ${label} don't arrive while paused; contacts already here stay.`,
    provider === "shopify"
      ? "Opt-outs still apply: someone who unsubscribes in Shopify is still suppressed."
      : "Opt-outs you record here still apply.",
    "Resuming catches up on what changed, quietly: no Loops start for anything from the paused time. Reconnecting the store also resumes it.",
  ];
}
