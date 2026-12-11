"use client";

import { integration, request } from "./connections.service";
import type { IndexerProvider, IndexerStreamEndpoint } from "./contracts";
import { ConnectionsError } from "./utils/connection-errors";
import {
  toIndexerStreamEndpoint,
  toIndexerStreamEndpoints,
} from "./utils/indexer-streams";

export type {
  IndexerProvider,
  IndexerStreamEndpoint,
} from "./contracts/indexer-streams";

const TIMEOUT_MS = 15_000;

/** Functions, not constants: computing them at import breaks tests that
 *  mock connections.service without `integration`. */
const listUrl = () => integration("indexer/endpoints");
const providerUrl = (provider: IndexerProvider, suffix = "") =>
  `${listUrl()}/${encodeURIComponent(provider)}${suffix}`;

const one = (data: unknown): IndexerStreamEndpoint => {
  const endpoint = toIndexerStreamEndpoint(data);
  if (!endpoint) {
    throw new ConnectionsError(
      "The server did not return the webhook URL.",
      "BAD_RESPONSE",
      200
    );
  }
  return endpoint;
};

/**
 * Per-workspace webhook URLs for indexer streams (Alchemy, QuickNode,
 * Goldsky, Moralis). The secret is in the URL path, so providers that cannot
 * send headers still reach us. OWNER/ADMIN only; the envelope, the org header
 * and error mapping come from the shared `request`.
 */
export const indexerStreamsService = {
  /** Every URL the workspace has. Null when the server has no such route
   *  yet (a 404), so the dialog keeps the header-based instructions. */
  async list(
    signal?: AbortSignal,
    orgId?: string
  ): Promise<IndexerStreamEndpoint[] | null> {
    try {
      const data = await request(
        { method: "GET", url: listUrl(), signal, timeout: TIMEOUT_MS },
        orgId
      );
      return toIndexerStreamEndpoints(data);
    } catch (e) {
      if (e instanceof ConnectionsError && e.status === 404) return null;
      throw e;
    }
  },

  /** Create the provider's URL, or answer the one it already has. */
  async create(
    provider: IndexerProvider,
    orgId?: string
  ): Promise<IndexerStreamEndpoint> {
    const data = await request(
      {
        method: "POST",
        url: listUrl(),
        data: { provider },
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    return one(data);
  },

  /** Save the provider's signing secret, or clear it with `null`. */
  async setSigningSecret(
    provider: IndexerProvider,
    secret: string | null,
    orgId?: string
  ): Promise<IndexerStreamEndpoint> {
    const data = await request(
      {
        method: "PUT",
        url: providerUrl(provider, "/signing-secret"),
        data: { secret },
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    return one(data);
  },

  /** A new URL; the old one stops working at once. */
  async rotate(
    provider: IndexerProvider,
    orgId?: string
  ): Promise<IndexerStreamEndpoint> {
    const data = await request(
      {
        method: "POST",
        url: providerUrl(provider, "/rotate"),
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    return one(data);
  },

  /** Delete the provider's URL; its deliveries are refused from then on. */
  async remove(provider: IndexerProvider, orgId?: string): Promise<void> {
    await request(
      { method: "DELETE", url: providerUrl(provider), timeout: TIMEOUT_MS },
      orgId
    );
  },
};
