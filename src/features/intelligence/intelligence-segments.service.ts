import type {
  IntelligenceCampaignFromQueryBody,
  IntelligenceCampaignFromQueryResponse,
  IntelligenceMetricsResponse,
  IntelligencePageParams,
  IntelligenceSchemaResponse,
  IntelligenceSegment,
  IntelligenceSegmentCreateBody,
  IntelligenceSegmentCreated,
  IntelligenceSegmentFromQueryBody,
  IntelligenceSegmentFromQueryResponse,
  IntelligenceSegmentFromWalletsBody,
  IntelligenceSegmentImportBody,
  IntelligenceSegmentImportResult,
  IntelligenceSegmentListParams,
  IntelligenceSegmentProfilesResponse,
  IntelligenceSegmentsListResponse,
  IntelligenceSegmentsMetricsResponse,
  IntelligenceSegmentUpdateBody,
} from "./contracts";
import { request, requestEnvelope } from "./intelligence-http";
import { normalizeSegmentProfiles } from "./utils/segment-profiles";

/** Intelligence API family: segments, schema/metrics and campaign-from-query calls. */
export const intelligenceSegmentsService = {
  createSegmentFromQuery(
    body: IntelligenceSegmentFromQueryBody,
    orgId?: string
  ) {
    return request<IntelligenceSegmentFromQueryResponse>(
      {
        method: "POST",
        url: "/intelligence/query/segments/from-query",
        data: body,
      },
      orgId
    );
  },

  /**
   * Create a segment from a wallet list - used when a chat answer has no stored
   * queryId (agentic/onchain answers), so the segment is seeded from the answer's
   * own wallet rows. Same response shape as createSegmentFromQuery.
   */
  createSegmentFromWallets(
    body: IntelligenceSegmentFromWalletsBody,
    orgId?: string
  ) {
    return request<IntelligenceSegmentFromQueryResponse>(
      {
        method: "POST",
        url: "/intelligence/query/segments/from-wallets",
        data: body,
      },
      orgId
    );
  },

  createCampaignFromQuery(
    body: IntelligenceCampaignFromQueryBody,
    orgId?: string
  ) {
    return request<IntelligenceCampaignFromQueryResponse>(
      {
        method: "POST",
        url: "/intelligence/query/campaign/from-query",
        data: body,
      },
      orgId
    );
  },

  getSchema(orgId?: string) {
    return request<IntelligenceSchemaResponse>(
      { method: "GET", url: "/intelligence/schema" },
      orgId
    );
  },

  getMetrics(orgId?: string) {
    return request<IntelligenceMetricsResponse>(
      { method: "GET", url: "/intelligence/metrics" },
      orgId
    );
  },

  listSegments(params?: IntelligenceSegmentListParams, orgId?: string) {
    return request<
      | IntelligenceSegmentsListResponse
      | { items?: IntelligenceSegment[] }
      | IntelligenceSegment[]
    >({ method: "GET", url: "/intelligence/segments", params }, orgId);
  },

  getSegmentsMetrics(orgId?: string) {
    return request<IntelligenceSegmentsMetricsResponse>(
      { method: "GET", url: "/intelligence/segments/metrics" },
      orgId
    );
  },

  getSegment(segmentId: string, orgId?: string) {
    return request<IntelligenceSegment>(
      { method: "GET", url: `/intelligence/segments/${segmentId}` },
      orgId
    );
  },

  createSegment(body: IntelligenceSegmentCreateBody, orgId?: string) {
    return request<IntelligenceSegmentCreated>(
      { method: "POST", url: "/intelligence/segments", data: body },
      orgId
    );
  },

  importSegmentFromQuery(body: IntelligenceSegmentImportBody, orgId?: string) {
    return request<IntelligenceSegmentImportResult>(
      {
        method: "POST",
        url: "/intelligence/segments/import-from-query",
        data: body,
      },
      orgId
    );
  },

  updateSegment(
    segmentId: string,
    body: IntelligenceSegmentUpdateBody,
    orgId?: string
  ) {
    return request<{ success?: boolean }>(
      {
        method: "PUT",
        url: `/intelligence/segments/${segmentId}`,
        data: body,
      },
      orgId
    );
  },

  deleteSegment(segmentId: string, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "DELETE", url: `/intelligence/segments/${segmentId}` },
      orgId
    );
  },

  refreshSegment(segmentId: string, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "POST", url: `/intelligence/segments/${segmentId}/refresh` },
      orgId
    );
  },

  /**
   * The backend returns `{ data: { data: rows }, meta: { totalItems, ... } }`:
   * the envelope hoists pagination `meta` OUT of `data`, so `request()`'s
   * single unwrap loses the total and leaves the rows under `data`, not
   * `items`. Reading `items`/`total` off that gave an empty table and
   * "0 total" for every segment. Read the envelope here, once.
   */
  async getSegmentProfiles(
    segmentId: string,
    params?: IntelligencePageParams,
    orgId?: string
  ): Promise<IntelligenceSegmentProfilesResponse> {
    const envelope = await requestEnvelope(
      {
        method: "GET",
        url: `/intelligence/segments/${segmentId}/profiles`,
        params,
      },
      orgId
    );
    return normalizeSegmentProfiles(envelope);
  },

  markSegmentUsed(segmentId: string, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "POST", url: `/intelligence/segments/${segmentId}/use` },
      orgId
    );
  },
};
