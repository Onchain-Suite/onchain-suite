"use client";

import { queryOptions, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { apiClient } from "@/lib/api-client";

import type { OrgHeaders } from "./use-campaign-org";
import { audienceQueries } from "@/audience";
import { campaignKeys } from "@/campaigns/campaigns.queries";
import type { SessionUserRef } from "@/campaigns/types/campaign-form";
import {
  selectAudienceLists,
  selectCampaignSegments,
  selectTagLists,
} from "@/campaigns/utils/audience-options";
import {
  canMemberDo,
  normalizeCurrentMemberAccess,
} from "@/campaigns/utils/member-access";
import { intelligenceQueries } from "@/intelligence";
import { senderIdentitiesQueries, senderIdentitiesSelectors } from "@/settings";

interface SessionLike {
  user?: { id?: string | null; email?: string | null } | null;
  session?: { userId?: string | null } | null;
}

/** The signed-in member's row in the org member list. */
const memberAccessQuery = (
  organizationId: string | null,
  userId: string | undefined,
  orgHeaders: OrgHeaders | undefined,
  sessionUser: SessionUserRef
) =>
  queryOptions({
    queryKey: campaignKeys.memberAccess(organizationId, userId),
    enabled: Boolean(organizationId && orgHeaders),
    retry: false,
    queryFn: async () => {
      const response = await apiClient.get(
        `/organizations/${organizationId}/members`,
        {
          headers: orgHeaders,
        }
      );
      return normalizeCurrentMemberAccess(response.data, sessionUser);
    },
  });

/** Sender identities plus what the signed-in member may do with them. */
export function useSenderAccess(
  organizationId: string | null,
  orgHeaders: OrgHeaders | undefined,
  session: SessionLike | null | undefined
) {
  const senderIdentitiesQuery = useQuery({
    ...senderIdentitiesQueries.list(organizationId),
    enabled: Boolean(organizationId),
    select: senderIdentitiesSelectors.verified,
  });

  const currentMemberAccessQuery = useQuery(
    memberAccessQuery(
      organizationId,
      session?.user?.id ?? undefined,
      orgHeaders,
      {
        email: session?.user?.email ?? null,
        id:
          typeof session?.user?.id === "string"
            ? session.user.id
            : typeof session?.session?.userId === "string"
              ? session.session.userId
              : null,
      }
    )
  );

  const verifiedSenderIdentities = useMemo(
    () => senderIdentitiesQuery.data ?? [],
    [senderIdentitiesQuery.data]
  );
  const currentMemberAccess = currentMemberAccessQuery.data;

  return {
    verifiedSenderIdentities,
    senderIdentitiesLoading: senderIdentitiesQuery.isLoading,
    canSendEmail: canMemberDo(currentMemberAccess, "canSendEmail"),
    canLaunchCampaigns: canMemberDo(currentMemberAccess, "canLaunchCampaigns"),
  };
}

/**
 * Everything the audience picker offers: intelligence segments, audience tags
 * (offered as `tag:<name>` and expanded to profile ids at save time) and saved
 * Lists. Refetched on focus because the picker is where users come back from
 * creating one.
 */
export function useAudienceSources(organizationId: string | null) {
  const segmentsQuery = useQuery({
    ...intelligenceQueries.segmentList({ limit: 100 }, organizationId),
    enabled: Boolean(organizationId),
    select: selectCampaignSegments,
    retry: false,
    refetchOnWindowFocus: true,
    staleTime: 0,
  });

  const tagsQuery = useQuery({
    ...audienceQueries.tags(organizationId),
    enabled: Boolean(organizationId),
    select: selectTagLists,
    retry: false,
    refetchOnWindowFocus: true,
    staleTime: 0,
  });

  const listsQuery = useQuery({
    ...audienceQueries.segments({ limit: 100 }, organizationId),
    enabled: Boolean(organizationId),
    select: selectAudienceLists,
    retry: false,
    refetchOnWindowFocus: true,
    staleTime: 0,
  });

  return { segmentsQuery, tagsQuery, listsQuery };
}
