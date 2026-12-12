"use client";

import { API_BASE_URL } from "@/lib/api-client";
import { getSelectedOrganizationId } from "@/lib/utils";

import { integration, request } from "./connections.service";
import type { OauthAuthorizeOptions, OauthStatus } from "./contracts";
import { ConnectionsError } from "./utils/connection-errors";
import { safeReturnTo } from "./utils/oauth-return";
import { toOauthStatus } from "./utils/oauth-status";

export type * from "./contracts/oauth";

/** A status read should answer fast; the panel falls back if it does not. */
const READ_TIMEOUT_MS = 15_000;

/**
 * OAuth connect for HubSpot, Salesforce, Intercom, Slack, Canva and Figma
 * (docs/backend.md, 2026-12-12): which providers this server can run a flow
 * for, and the URL that starts one.
 */
export const oauthService = {
  /**
   * Which providers have an OAuth app on this server. Null when the server is
   * older than the route (a 404): callers treat that as "unknown" and keep
   * the connect button live, as it was before.
   */
  async status(
    signal?: AbortSignal,
    orgId?: string
  ): Promise<OauthStatus | null> {
    try {
      const data = await request(
        {
          method: "GET",
          url: integration("oauth/status"),
          signal,
          timeout: READ_TIMEOUT_MS,
        },
        orgId
      );
      return toOauthStatus(data);
    } catch (e) {
      if (e instanceof ConnectionsError && e.status === 404) return null;
      throw e;
    }
  },

  /**
   * OAuth has to be a top-level navigation (the backend answers with a 302 to
   * the provider). The proxy turns `orgId` into the `x-org-id` header, since a
   * navigation cannot carry one. `returnTo` is sent only when the backend
   * allowlist would take it (see `safeReturnTo`); otherwise it is left off.
   */
  authorizeUrl(
    connector: string,
    orgId?: string,
    options: OauthAuthorizeOptions = {}
  ): string {
    const resolved = orgId ?? getSelectedOrganizationId() ?? null;
    const returnTo = safeReturnTo(options.returnTo);
    const query = [
      ...(resolved ? [`orgId=${encodeURIComponent(resolved)}`] : []),
      ...(options.sandbox && connector === "salesforce" ? ["sandbox=1"] : []),
      ...(returnTo ? [`returnTo=${encodeURIComponent(returnTo)}`] : []),
    ].join("&");
    const path = integration(`oauth/${connector}/authorize`);
    return `${API_BASE_URL}${path}${query ? `?${query}` : ""}`;
  },
};
