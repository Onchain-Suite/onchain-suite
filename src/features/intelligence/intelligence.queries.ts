import { queryOptions } from "@tanstack/react-query";

import { getSelectedOrganizationId } from "@/lib/utils";

import type { IntelligenceSegmentListParams } from "./contracts";
import { intelligenceSegmentsService } from "./intelligence-segments.service";

export const intelligenceKeys = {
  all: ["intelligence"] as const,
  /** Under ["intelligence", "segments"], so segment writes refresh it too. */
  segmentList: (
    orgId: string | null,
    params: IntelligenceSegmentListParams = {}
  ) => [...intelligenceKeys.all, "segments", "list", orgId, params] as const,
};

/**
 * One endpoint, one key: `GET /intelligence/segments` is read by the audience
 * page, its Segments tab and the campaign form. The params are part of the
 * key, so two page sizes are two requests; the response shape is normalised by
 * each reader with `select`.
 */
export const intelligenceQueries = {
  segmentList: (
    params?: IntelligenceSegmentListParams,
    organizationId?: string | null
  ) => {
    const orgId = organizationId ?? getSelectedOrganizationId() ?? null;
    return queryOptions({
      queryKey: intelligenceKeys.segmentList(orgId, params),
      queryFn: () =>
        intelligenceSegmentsService.listSegments(params, orgId ?? undefined),
      retry: false,
      staleTime: 60_000,
    });
  },
};
