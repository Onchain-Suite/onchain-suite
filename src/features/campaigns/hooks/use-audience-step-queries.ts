"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { audienceQueries, audienceService } from "@/audience";
import type { ContactOption } from "@/campaigns/components/campaign-form/audience-selector";
import {
  CONTACTS_PAGE_LIMIT,
  REACH_SAMPLE_LIMIT,
} from "@/campaigns/constants/audience-step";
import type { ReachableCounts } from "@/campaigns/types";
import {
  extractTotalItems,
  toContactOptions,
} from "@/campaigns/utils/audience-step-contacts";
import { summarizeReach } from "@/campaigns/utils/audience-step-reach";
import { smartSendingService } from "@/settings";

export interface UseAudienceStepQueriesParams {
  organizationId: string | null | undefined;
  /** The debounced contact-picker search term. */
  contactSearch: string;
}

const EMPTY_CONTACTS: ContactOption[] = [];

/** Everything the audience step reads from the server. */
export function useAudienceStepQueries({
  organizationId,
  contactSearch,
}: UseAudienceStepQueriesParams) {
  // Individual contacts (reachable on at least one channel) selectable
  // directly, so a campaign can go to specific people with no tags/segments.
  // The per-channel filter is applied at render so switching channel never
  // refetches.
  const contactsQuery = useQuery({
    queryKey: ["audience", "profiles", "campaign-contacts", contactSearch],
    queryFn: async () => {
      const res = await audienceService.listProfiles({
        page: 1,
        limit: CONTACTS_PAGE_LIMIT,
        ...(contactSearch ? { q: contactSearch } : {}),
      });
      return toContactOptions(res);
    },
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 30_000,
  });
  const contacts = useMemo(
    () => contactsQuery.data ?? EMPTY_CONTACTS,
    [contactsQuery.data]
  );

  // The suppression window is org-configurable, so read it rather than quoting
  // a hardcoded number. `windowHours` always comes back concrete.
  const smartSendingQuery = useQuery({
    queryKey: ["organization", "settings", "smart-sending"],
    queryFn: () => smartSendingService.getSettings(),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000,
  });

  // Live audience totals so "Everyone" shows a real reachable count.
  const overviewQuery = useQuery({
    ...audienceQueries.overview(organizationId ?? null),
    enabled: Boolean(organizationId),
  });

  // Robust total-contacts fallback (the overview may omit reachable counts).
  const audienceCountQuery = useQuery({
    queryKey: ["audience", "profiles", "count"],
    queryFn: async () =>
      extractTotalItems(
        await audienceService.listProfiles({ page: 1, limit: 1 })
      ),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });

  const reachableCountQuery = useQuery({
    queryKey: ["audience", "campaign-reachable-count"],
    queryFn: async () =>
      summarizeReach(
        await audienceService.listProfiles({
          page: 1,
          limit: REACH_SAMPLE_LIMIT,
          include: "wallets,attributes,tags",
        })
      ),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });
  // Trust the exact client-side counts only when the whole audience was seen;
  // above the page cap defer to the (under-counting) overview aggregate.
  const reach = reachableCountQuery.data?.complete
    ? reachableCountQuery.data
    : null;
  const computedTagReach: Record<string, ReachableCounts> | null =
    reach?.tagReach ?? null;

  return {
    contacts,
    contactsLoading: contactsQuery.isLoading,
    smartSendingWindow: smartSendingQuery.data?.windowHours ?? null,
    overview: overviewQuery.data,
    audienceTotal: audienceCountQuery.data ?? null,
    computedTagReach,
    computedEmailReachable: reach?.email ?? null,
    computedPushReachable: reach?.push ?? null,
  };
}
