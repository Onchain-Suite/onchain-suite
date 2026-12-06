import { queryOptions } from "@tanstack/react-query";

import { PER_GROUP } from "./palette-model";
import { aiSearchService } from "@/ai-search/ai-search.service";
import { audienceService } from "@/audience/audience.service";
import { automationService } from "@/automation/automation.service";
import { campaignsService } from "@/campaigns/campaigns.service";
import { formsService } from "@/forms/forms.service";

/** Campaigns and forms have no search endpoint: one capped page, filtered client-side. */
const CLIENT_LIST_LIMIT = 100;

const common = { retry: false, staleTime: 30_000 } as const;
const cachedList = { retry: false, staleTime: 60_000 } as const;

/** Keys carry the org id, so switching workspace never serves another's rows. */
export const paletteKeys = {
  all: ["palette"] as const,
  contacts: (org: string, query: string) =>
    ["palette", org, "contacts", query] as const,
  loops: (org: string, query: string) =>
    ["palette", org, "loops", query] as const,
  segments: (org: string, query: string) =>
    ["palette", org, "segments", query] as const,
  content: (org: string, query: string) =>
    ["palette", org, "content", query] as const,
  campaigns: (org: string) => ["palette", org, "campaigns"] as const,
  forms: (org: string) => ["palette", org, "forms"] as const,
};

/** Gate each with `enabled` at the call site (palette open, query long enough). */
export const paletteQueries = {
  contacts: (org: string, query: string) =>
    queryOptions({
      ...common,
      queryKey: paletteKeys.contacts(org, query),
      queryFn: ({ signal }) =>
        audienceService.listProfiles(
          { q: query, limit: PER_GROUP },
          undefined,
          { signal }
        ),
    }),

  loops: (org: string, query: string) =>
    queryOptions({
      ...common,
      queryKey: paletteKeys.loops(org, query),
      queryFn: () =>
        automationService.searchAutomations({ q: query, limit: PER_GROUP }),
    }),

  segments: (org: string, query: string) =>
    queryOptions({
      ...common,
      queryKey: paletteKeys.segments(org, query),
      queryFn: () =>
        audienceService.listSegments({ q: query, limit: PER_GROUP }),
    }),

  content: (org: string, query: string) =>
    queryOptions({
      ...common,
      queryKey: paletteKeys.content(org, query),
      queryFn: () => aiSearchService.search(query, PER_GROUP),
    }),

  campaigns: (org: string) =>
    queryOptions({
      ...cachedList,
      queryKey: paletteKeys.campaigns(org),
      queryFn: () =>
        campaignsService.listCampaigns({ limit: CLIENT_LIST_LIMIT }),
    }),

  forms: (org: string) =>
    queryOptions({
      ...cachedList,
      queryKey: paletteKeys.forms(org),
      queryFn: () => formsService.listForms(),
    }),
};
