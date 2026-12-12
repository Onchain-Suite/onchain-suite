import { queryOptions } from "@tanstack/react-query";

import { apiClient } from "@/lib/api-client";

import { organizationMembersService } from "./organization-members.service";
import { resolveAccent, resolvePrimaryLogo } from "./utils/branding";
import { OrganizationMembersError } from "./utils/organization-members-error";

export const accountKeys = {
  all: ["account"] as const,
  members: (orgId: string | null) =>
    [...accountKeys.all, "members", orgId] as const,
  branding: (orgId: string | null) =>
    [...accountKeys.all, "branding", orgId] as const,
};

/** 401/403 means "not allowed to list invites"; everything else is a failure. */
function noInvitesIfRefused(error: unknown): never[] {
  if (
    error instanceof OrganizationMembersError &&
    (error.status === 401 || error.status === 403)
  ) {
    return [];
  }
  throw error;
}

export const accountQueries = {
  /**
   * Roster and pending invites. A failed members read rejects, so a card can
   * show an error instead of an empty roster. An invites read refused with
   * 401/403 reads as no pending invites (roles that may see the roster but
   * not list invites); any other failure rejects too, so the seat count is
   * never an undercount.
   */
  members: (orgId: string | null) =>
    queryOptions({
      queryKey: accountKeys.members(orgId),
      enabled: Boolean(orgId),
      queryFn: async () => {
        if (!orgId) return { members: [], invites: [] };
        const [members, invites] = await Promise.all([
          organizationMembersService.listMembers(orgId),
          organizationMembersService
            .listInvites(orgId)
            .catch(noInvitesIfRefused),
        ]);
        return { members, invites };
      },
    }),
  /** Org logo and accent, read through the org-scoped API (not the proxy). */
  branding: (orgId: string | null) =>
    queryOptions({
      queryKey: accountKeys.branding(orgId),
      enabled: Boolean(orgId),
      queryFn: async () => {
        const res = await apiClient.get("/organization/branding", {
          headers: orgId
            ? { "x-org-id": orgId, "x-onchain-silent-error": "1" }
            : undefined,
        });
        return {
          logoUrl: resolvePrimaryLogo(res.data),
          accent: resolveAccent(res.data),
        };
      },
    }),
};
