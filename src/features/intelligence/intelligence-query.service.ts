import { apiClient } from "@/lib/api-client";

import type {
  IntelligenceCsvDownload,
  IntelligenceGenerateSqlBody,
  IntelligenceGenerateSqlResponse,
  IntelligencePageParams,
  IntelligenceProtocolListParams,
  IntelligenceProtocolRegistryEntry,
  IntelligenceProtocolRegistryListResponse,
  IntelligenceProtocolUpsertBody,
  IntelligenceQueryCacheDeleteResult,
  IntelligenceQueryCacheDetailResponse,
  IntelligenceQueryCacheListResponse,
  IntelligenceQueryCacheParams,
  IntelligenceQueryHistoryItem,
  IntelligenceQueryReportDataResponse,
  IntelligenceQueryResultsResponse,
  IntelligenceQueryRunResponse,
  IntelligenceQuerySaveResponse,
  IntelligenceQueryStartersResponse,
  IntelligenceQueryStatusResponse,
  IntelligenceQuerySuggestionRequest,
  IntelligenceQuerySuggestionsAnalyticsResponse,
  IntelligenceQuerySuggestionsResponse,
  IntelligenceQuerySuggestionTrackRequest,
  IntelligenceQuerySuggestionTrackResponse,
  IntelligenceQuerySummaryResponse,
  IntelligenceQueryValidateResponse,
  IntelligenceRunQueryBody,
} from "./contracts";
import { pickOrgId, request } from "./intelligence-http";

/** Intelligence API family: SQL query run/read/suggest/cache calls. */
export const intelligenceQueryService = {
  runQuery(body: IntelligenceRunQueryBody, orgId?: string) {
    return request<IntelligenceQueryRunResponse>(
      { method: "POST", url: "/intelligence/query/run", data: body },
      orgId
    );
  },

  getQueryStarters(orgId?: string) {
    return request<IntelligenceQueryStartersResponse>(
      { method: "GET", url: "/intelligence/query/starters" },
      orgId
    );
  },

  getQuerySuggestions(
    body: IntelligenceQuerySuggestionRequest,
    orgId?: string
  ) {
    return request<IntelligenceQuerySuggestionsResponse>(
      { method: "POST", url: "/intelligence/query/suggestions", data: body },
      orgId
    );
  },

  listQueryProtocols(params?: IntelligenceProtocolListParams, orgId?: string) {
    return request<IntelligenceProtocolRegistryListResponse>(
      { method: "GET", url: "/intelligence/query/protocols", params },
      orgId
    );
  },

  upsertQueryProtocol(body: IntelligenceProtocolUpsertBody, orgId?: string) {
    return request<IntelligenceProtocolRegistryEntry>(
      { method: "POST", url: "/intelligence/query/protocols", data: body },
      orgId
    );
  },

  trackQuerySuggestion(
    logId: string,
    body: IntelligenceQuerySuggestionTrackRequest,
    orgId?: string
  ) {
    return request<IntelligenceQuerySuggestionTrackResponse>(
      {
        method: "POST",
        url: `/intelligence/query/suggestions/${logId}/track`,
        data: body,
      },
      orgId
    );
  },

  getQuerySuggestionsAnalytics(orgId?: string) {
    return request<IntelligenceQuerySuggestionsAnalyticsResponse>(
      { method: "GET", url: "/intelligence/query/suggestions/analytics" },
      orgId
    );
  },

  generateSql(body: IntelligenceGenerateSqlBody, orgId?: string) {
    return request<IntelligenceGenerateSqlResponse>(
      { method: "POST", url: "/intelligence/query/generate-sql", data: body },
      orgId
    );
  },

  validateQuery(body: { query: string }, orgId?: string) {
    return request<IntelligenceQueryValidateResponse>(
      { method: "POST", url: "/intelligence/query/validate", data: body },
      orgId
    );
  },

  getQueryHistory(orgId?: string) {
    return request<
      | { items?: IntelligenceQueryHistoryItem[] }
      | IntelligenceQueryHistoryItem[]
    >({ method: "GET", url: "/intelligence/query/history" }, orgId);
  },

  getQueryStatus(queryId: string, orgId?: string) {
    return request<IntelligenceQueryStatusResponse>(
      { method: "GET", url: `/intelligence/query/${queryId}/status` },
      orgId
    );
  },

  getQueryResults(
    queryId: string,
    params?: IntelligencePageParams,
    orgId?: string
  ) {
    return request<IntelligenceQueryResultsResponse>(
      {
        method: "GET",
        url: `/intelligence/query/${queryId}/results`,
        params,
      },
      orgId
    );
  },

  getQuerySummary(queryId: string, orgId?: string) {
    return request<IntelligenceQuerySummaryResponse>(
      { method: "GET", url: `/intelligence/query/${queryId}/summary` },
      orgId
    );
  },

  /**
   * Chart-ready report payload for a stored query (typed columns, suggested
   * line/bar/pie charts, per-numeric-column stats, bounded table).
   */
  getQueryReportData(queryId: string, orgId?: string) {
    return request<IntelligenceQueryReportDataResponse>(
      { method: "GET", url: `/intelligence/query/${queryId}/report-data` },
      orgId
    );
  },

  /**
   * Downloads the stored query results as CSV. Fetched as a blob (rather than
   * a plain link) so the `x-org-id` header rides along with the session
   * cookie. Returns the blob plus the filename from `Content-Disposition`.
   */
  async downloadQueryCsv(
    queryId: string,
    orgId?: string
  ): Promise<IntelligenceCsvDownload> {
    const resolvedOrgId = pickOrgId(orgId);
    const res = await apiClient.request<Blob>({
      method: "GET",
      url: `/intelligence/query/${queryId}/export.csv`,
      responseType: "blob",
      headers: {
        ...(resolvedOrgId ? { "x-org-id": resolvedOrgId } : {}),
        "x-onchain-silent-error": "1",
      },
    });
    const disposition = String(res.headers?.["content-disposition"] ?? "");
    const match = /filename="?([^";]+)"?/i.exec(disposition);
    return {
      blob: res.data,
      filename: match?.[1] ?? `onchainsuite-report-${queryId}.csv`,
    };
  },

  listQueryCache(params?: IntelligenceQueryCacheParams, orgId?: string) {
    return request<IntelligenceQueryCacheListResponse>(
      { method: "GET", url: "/intelligence/query/cache", params },
      orgId
    );
  },

  getQueryCacheEntry(cacheId: string, orgId?: string) {
    return request<IntelligenceQueryCacheDetailResponse>(
      { method: "GET", url: `/intelligence/query/cache/${cacheId}` },
      orgId
    );
  },

  deleteQueryCacheEntry(cacheId: string, orgId?: string) {
    return request<IntelligenceQueryCacheDeleteResult>(
      { method: "DELETE", url: `/intelligence/query/cache/${cacheId}` },
      orgId
    );
  },

  saveQuery(queryId: string, body: { name: string }, orgId?: string) {
    return request<IntelligenceQuerySaveResponse>(
      {
        method: "POST",
        url: `/intelligence/query/${queryId}/save`,
        data: body,
      },
      orgId
    );
  },
};
