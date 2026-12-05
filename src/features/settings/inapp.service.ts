"use client";

import { queryOptions } from "@tanstack/react-query";

import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId } from "@/lib/utils";

import {
  type InAppOrigin,
  type InAppStatus,
  normalizeInAppOrigins,
  normalizeInAppStatus,
} from "./utils/inapp-status";

/**
 * Read-only client for the in-app (web SDK) integration status and allow-listed
 * origins. The settings panel owns the full read/write surface; this is the lean
 * read the campaign wizard uses to tell whether web in-app push is set up.
 *
 * `x-onchain-silent-error` keeps a 403 (non-admin) from raising a global toast -
 * the caller treats an error as "readiness unknown" rather than "not ready".
 */
const pickOrgId = (orgId?: string) =>
  orgId ?? getSelectedOrganizationId() ?? null;

const get = async (url: string, orgId?: string): Promise<unknown> => {
  const resolved = pickOrgId(orgId);
  const res = await apiClient.request<unknown>({
    method: "GET",
    url,
    headers: {
      ...(resolved ? { "x-org-id": resolved } : {}),
      "x-onchain-silent-error": "1",
    },
  });
  return res.data;
};

export const inAppService = {
  /** `GET /integrations/inapp/status` - publishable keys + live session count. */
  async getStatus(orgId?: string): Promise<InAppStatus> {
    return normalizeInAppStatus(await get("/integrations/inapp/status", orgId));
  },

  /** `GET /integrations/inapp/origins` - the allow-listed web origins. */
  async listOrigins(orgId?: string): Promise<InAppOrigin[]> {
    return normalizeInAppOrigins(
      await get("/integrations/inapp/origins", orgId)
    );
  },
};

export const inAppKeys = {
  all: ["integrations", "inapp"] as const,
  status: (orgId: string | null) =>
    [...inAppKeys.all, "status", orgId] as const,
  origins: (orgId: string | null) =>
    [...inAppKeys.all, "origins", orgId] as const,
};

/**
 * One endpoint, one key: every reader of the in-app status and origins (the
 * Settings card, the setup checklist, the campaign and channel readiness
 * hooks) uses these, so each request fires once per page and the cache always
 * holds the normalized shape. `retry: false`: an error means "readiness
 * unknown" to the callers, not something to retry.
 */
export const inAppQueries = {
  status: (organizationId?: string | null) => {
    const orgId = pickOrgId(organizationId ?? undefined);
    return queryOptions({
      queryKey: inAppKeys.status(orgId),
      retry: false,
      queryFn: () => inAppService.getStatus(orgId ?? undefined),
    });
  },
  origins: (organizationId?: string | null) => {
    const orgId = pickOrgId(organizationId ?? undefined);
    return queryOptions({
      queryKey: inAppKeys.origins(orgId),
      retry: false,
      queryFn: () => inAppService.listOrigins(orgId ?? undefined),
    });
  },
};
