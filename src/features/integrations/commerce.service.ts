"use client";

import {
  connectionsService,
  integration,
  request,
} from "./connections.service";
import { connectorRunsService } from "./connector-runs.service";
import type {
  CommerceProvider,
  CommerceSettings,
  CommerceSettingsState,
  CommerceStatus,
  WooKeysBody,
} from "./contracts";
import {
  toCommerceSettings,
  toCommerceSettingsBody,
  toCommerceStatus,
} from "./utils/commerce";
import { ConnectionsError } from "./utils/connection-errors";
import type { ImportConsentDeclaration } from "@/audience";

export type * from "./contracts/commerce";

const TIMEOUT_MS = 15_000;
/** Probing a WooCommerce store can wait on a slow WordPress host. */
const CONNECT_TIMEOUT_MS = 30_000;
const commerce = (provider: CommerceProvider, tail: string) =>
  integration(`commerce/${provider}/${tail}`);

function authorizeUrlOf(data: unknown): string {
  const url =
    data && typeof data === "object" && "authorizeUrl" in data
      ? (data as { authorizeUrl: unknown }).authorizeUrl
      : null;
  if (typeof url !== "string" || !/^https:\/\//.test(url)) {
    throw new ConnectionsError(
      "The server did not return where to approve the connection.",
      "BAD_RESPONSE",
      200
    );
  }
  return url;
}

/**
 * Shopify and WooCommerce stores (onchain-backend `integrations/commerce`,
 * staging 2026-12-15). Reads are open to members; every write is
 * OWNER/ADMIN. Errors are `ConnectionsError` with the backend's `code`
 * (`SHOPIFY_*`, `WOOCOMMERCE_*`, `COMMERCE_*`); a route this server lacks
 * (pause and resume, before they ship) is `NOT_DEPLOYED`.
 */
export const commerceService = {
  async status(
    provider: CommerceProvider,
    signal?: AbortSignal,
    orgId?: string
  ): Promise<CommerceStatus> {
    const data = await request(
      {
        method: "GET",
        url: commerce(provider, "status"),
        signal,
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    return toCommerceStatus(data);
  },

  async settings(
    provider: CommerceProvider,
    signal?: AbortSignal,
    orgId?: string
  ): Promise<CommerceSettingsState> {
    const data = await request(
      {
        method: "GET",
        url: commerce(provider, "settings"),
        signal,
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    return toCommerceSettings(data);
  },

  async saveSettings(
    provider: CommerceProvider,
    body: CommerceSettings,
    orgId?: string
  ): Promise<CommerceSettingsState> {
    const data = await request(
      {
        method: "PUT",
        url: commerce(provider, "settings"),
        data: toCommerceSettingsBody(provider, body),
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    return toCommerceSettings(data);
  },

  /** 409 `COMMERCE_SYNC_RUNNING` while one runs, `COMMERCE_SYNC_PAUSED`
   *  while paused. */
  async sync(provider: CommerceProvider, orgId?: string): Promise<void> {
    await request(
      { method: "POST", url: commerce(provider, "sync"), timeout: TIMEOUT_MS },
      orgId
    );
  },

  async pause(
    provider: CommerceProvider,
    orgId?: string
  ): Promise<CommerceStatus> {
    const data = await request(
      { method: "POST", url: commerce(provider, "pause"), timeout: TIMEOUT_MS },
      orgId
    );
    return toCommerceStatus(data);
  },

  async resume(
    provider: CommerceProvider,
    orgId?: string
  ): Promise<CommerceStatus> {
    const data = await request(
      {
        method: "POST",
        url: commerce(provider, "resume"),
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    return toCommerceStatus(data);
  },

  /** Shopify's consent screen for a shop (`acme.myshopify.com`). */
  async shopifyConnect(shop: string, orgId?: string): Promise<string> {
    const data = await request(
      {
        method: "POST",
        url: integration("shopify/connect"),
        data: { shop },
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    return authorizeUrlOf(data);
  },

  /** The store's own approve screen (`/wc-auth/v1/authorize`). */
  async wooConnect(storeUrl: string, orgId?: string): Promise<string> {
    const data = await request(
      {
        method: "POST",
        url: integration("woocommerce/connect"),
        data: { storeUrl },
        timeout: CONNECT_TIMEOUT_MS,
      },
      orgId
    );
    return authorizeUrlOf(data);
  },

  /** Connect with pasted Read/Write keys instead of the approve screen. */
  async wooKeys(body: WooKeysBody, orgId?: string): Promise<CommerceStatus> {
    const data = await request(
      {
        method: "POST",
        url: integration("woocommerce/keys"),
        data: body,
        timeout: CONNECT_TIMEOUT_MS,
      },
      orgId
    );
    return toCommerceStatus(data);
  },

  /** How WooCommerce customers opted in: the Migrate declaration, which
   *  releases the consent hold and starts a resync. */
  async declareWooConsent(
    consent: ImportConsentDeclaration,
    orgId?: string
  ): Promise<void> {
    await connectorRunsService.start("woocommerce", { consent }, orgId);
  },

  /** Shopify: uninstalls the app. WooCommerce: removes our webhooks. */
  async disconnect(provider: CommerceProvider, orgId?: string): Promise<void> {
    await connectionsService.remove(provider, orgId);
  },
};
