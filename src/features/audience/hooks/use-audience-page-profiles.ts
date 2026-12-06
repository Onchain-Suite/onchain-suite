"use client";

import { useQuery } from "@tanstack/react-query";

import type { ProfilesPageParams } from "../audience.queries";
import { audiencePanelQueries } from "../audience-panels.queries";

export function useAudiencePageProfiles(params: ProfilesPageParams) {
  return useQuery(audiencePanelQueries.profilesPage(params));
}
