import { queryOptions } from "@tanstack/react-query";

import { apiClient } from "@/lib/api-client";

import { organizationMembersService } from "./organization-members.service";
import { resolveAccent, resolvePrimaryLogo } from "./utils/branding";

export const accountKeys = {
  all: ["account"] as const,
  members: (orgId: string | null) =>
    [...accountKeys.all, "members", orgId] as const,
  branding: (orgId: string | null) =>
    [...accountKeys.all, "branding", orgId] as const,
};

export const accountQueries = {
  /** Roster and pending invites; a failed half reads as empty (as before). */
  members: (orgId: string | null) =>
    queryOptions({
      queryKey: accountKeys.members(orgId),
      enabled: Boolean(orgId),
      queryFn: async () => {
        if (!orgId) return { members: [], invites: [] };
        const [members, invites] = await Promise.all([
          organizationMembersService.listMembers(orgId).catch(() => []),
          organizationMembersService.listInvites(orgId).catch(() => []),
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
