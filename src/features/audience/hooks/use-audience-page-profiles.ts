"use client";

import {
  keepPreviousData,
  queryOptions,
  useQuery,
} from "@tanstack/react-query";

import { audienceService } from "../audience.service";
import { PROFILES_INCLUDE } from "../constants/audience-page";
import type { ContactSortDir } from "../types/audience-page";
import { normalizeProfilesPage } from "../utils/audience-page-contacts";
import { AUDIENCE_PROFILES_KEY } from "./use-contact-fields";

export interface ProfilesPageParams {
  page: number;
  limit: number;
  sortDir: ContactSortDir | null;
}

/** One server page of contacts. Lives under `["audience", "profiles"]` so every profile invalidation reaches it. */
export const audiencePageProfiles = (params: ProfilesPageParams) =>
  queryOptions({
    queryKey: [...AUDIENCE_PROFILES_KEY, params] as const,
    queryFn: async () =>
      normalizeProfilesPage(
        await audienceService.listProfiles({
          page: params.page,
          limit: params.limit,
          include: PROFILES_INCLUDE,
          ...(params.sortDir
            ? { sort: "portfolioValueUsd", direction: params.sortDir }
            : {}),
        })
      ),
    placeholderData: keepPreviousData,
    retry: false,
    refetchOnWindowFocus: false,
  });

export function useAudiencePageProfiles(params: ProfilesPageParams) {
  return useQuery(audiencePageProfiles(params));
}
