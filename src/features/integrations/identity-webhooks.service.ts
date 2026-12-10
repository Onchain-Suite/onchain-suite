"use client";

import { request } from "./connections.service";
import type { IdentityWebhook, IdentityWebhookSecretBody } from "./contracts";
import { ConnectionsError } from "./utils/connection-errors";
import { toIdentityWebhook } from "./utils/identity-webhooks";

export type {
  IdentityWebhook,
  IdentityWebhookSecretBody,
} from "./contracts/identity-webhooks";

const path = (connector: string) =>
  `/organization/connections/${encodeURIComponent(connector)}/webhook`;

/**
 * Live updates from an identity provider: the URL to paste into its
 * dashboard and the signing secret its events are checked with. OWNER/ADMIN
 * only, like the rest of connections. The envelope, the org header and error
 * mapping come from the shared `request`.
 */
export const identityWebhooksService = {
  /**
   * Null when the server has no webhook route for this connector (a 404:
   * not deployed yet, or a provider it does not take events from), so the
   * UI can leave the section out instead of showing an error.
   */
  async get(
    connector: string,
    signal?: AbortSignal,
    orgId?: string
  ): Promise<IdentityWebhook | null> {
    try {
      const data = await request(
        { method: "GET", url: path(connector), signal },
        orgId
      );
      return toIdentityWebhook(data);
    } catch (e) {
      if (e instanceof ConnectionsError && e.status === 404) return null;
      throw e;
    }
  },

  async saveSecret(
    connector: string,
    body: IdentityWebhookSecretBody,
    orgId?: string
  ): Promise<IdentityWebhook> {
    const data = await request(
      { method: "PUT", url: path(connector), data: body },
      orgId
    );
    const webhook = toIdentityWebhook(data);
    if (!webhook) {
      throw new ConnectionsError(
        "The server did not return the webhook.",
        "BAD_RESPONSE",
        200
      );
    }
    return webhook;
  },

  /** Forget the signing secret; events stop being accepted. */
  async remove(connector: string, orgId?: string): Promise<void> {
    await request({ method: "DELETE", url: path(connector) }, orgId);
  },
};
