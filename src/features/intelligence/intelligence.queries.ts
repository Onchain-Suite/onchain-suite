import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";

import { getSelectedOrganizationId } from "@/lib/utils";

import type {
  IntelligencePageParams,
  IntelligenceSegmentListParams,
  SegmentRules,
} from "./contracts";
import { intelligenceService } from "./intelligence.service";
import { intelligenceSegmentsService } from "./intelligence-segments.service";
import { segmentRulesService } from "./segment-rules.service";
import { extractSegments, extractSegmentsPage } from "./utils/segment-builder";

export const intelligenceKeys = {
  all: ["intelligence"] as const,
  /** Under ["intelligence", "segments"], so segment writes refresh it too. */
  segmentList: (
    orgId: string | null,
    params: IntelligenceSegmentListParams = {}
  ) => [...intelligenceKeys.all, "segments", "list", orgId, params] as const,
  /** Prefix of every segment read (list, detail, profiles, preview). */
  segments: () => [...intelligenceKeys.all, "segments"] as const,
  segmentsMetrics: () => [...intelligenceKeys.segments(), "metrics"] as const,
  segmentSavedPages: () =>
    [...intelligenceKeys.segments(), "saved-pages"] as const,
  segmentPreview: (rules: SegmentRules | null) =>
    [...intelligenceKeys.segments(), "preview", rules] as const,
  segment: (segmentId: string) =>
    [...intelligenceKeys.segments(), segmentId] as const,
  segmentExplain: (segmentId: string) =>
    [...intelligenceKeys.segment(segmentId), "explain"] as const,
  segmentProfilesRoot: (segmentId: string) =>
    [...intelligenceKeys.segment(segmentId), "profiles"] as const,
  segmentProfiles: (segmentId: string, page: IntelligencePageParams) =>
    [...intelligenceKeys.segmentProfilesRoot(segmentId), page] as const,
  /** Prefix of every report read (detail, metrics, summary). */
  reports: () => [...intelligenceKeys.all, "reports"] as const,
  reportsMetrics: () => [...intelligenceKeys.reports(), "metrics"] as const,
  reportsSummary: () => [...intelligenceKeys.reports(), "summary"] as const,
  report: (reportId: string) =>
    [...intelligenceKeys.reports(), reportId] as const,
  /** Prefix of every SQL query read (history, starters, per-query reads). */
  query: () => [...intelligenceKeys.all, "query"] as const,
  queryHistory: () => [...intelligenceKeys.query(), "history"] as const,
  queryStarters: () => [...intelligenceKeys.query(), "starters"] as const,
  queryStatus: (queryId: string | null) =>
    [...intelligenceKeys.query(), queryId, "status"] as const,
  queryResults: (queryId: string | null, page: IntelligencePageParams) =>
    [...intelligenceKeys.query(), queryId, "results", page] as const,
  querySummary: (queryId: string | null) =>
    [...intelligenceKeys.query(), queryId, "summary"] as const,
  queryReportData: (queryId: string) =>
    [...intelligenceKeys.query(), queryId, "report-data"] as const,
  enrichmentStatus: () =>
    [...intelligenceKeys.all, "enrichment", "status"] as const,
  credits: () => [...intelligenceKeys.all, "credits"] as const,
  nftEnrichment: (orgId: string | null) =>
    [...intelligenceKeys.all, "enrichment", "nft", orgId] as const,
};

/**
 * One endpoint, one key: `GET /intelligence/segments` is read by the audience
 * page, its Segments tab and the campaign form. The params are part of the
 * key, so two page sizes are two requests; the response shape is normalised by
 * each reader with `select`.
 */
const segmentQueries = {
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

const NO_RETRY = { retry: false, refetchOnWindowFocus: false } as const;

const readQueries = {
  segmentsMetrics: () =>
    queryOptions({
      queryKey: intelligenceKeys.segmentsMetrics(),
      queryFn: () => intelligenceService.getSegmentsMetrics(),
      ...NO_RETRY,
    }),
  /** Pages every segment; its own key, apart from the plain list query. */
  segmentSavedPages: (pageSize: number) =>
    infiniteQueryOptions({
      queryKey: intelligenceKeys.segmentSavedPages(),
      initialPageParam: 1,
      queryFn: async ({ pageParam }) => {
        const res = await segmentRulesService.listSegmentsPage(
          pageParam,
          pageSize
        );
        return {
          segments: extractSegments(res),
          page: extractSegmentsPage(res),
        };
      },
      getNextPageParam: (last, pages) =>
        last.page?.hasNextPage ? pages.length + 1 : undefined,
      ...NO_RETRY,
    }),
  segmentPreview: (rules: SegmentRules | null) =>
    queryOptions({
      queryKey: intelligenceKeys.segmentPreview(rules),
      queryFn: ({ signal }) => {
        // `enabled` guarantees rules, but narrow explicitly for the type.
        if (!rules) throw new Error("No preview rules");
        return segmentRulesService.previewRules(rules, undefined, { signal });
      },
      enabled: rules !== null,
      staleTime: 30_000,
      ...NO_RETRY,
    }),
  segment: (segmentId: string) =>
    queryOptions({
      queryKey: intelligenceKeys.segment(segmentId),
      queryFn: () => intelligenceService.getSegment(segmentId),
      enabled: segmentId.length > 0,
      ...NO_RETRY,
    }),
  segmentExplain: (segmentId: string) =>
    queryOptions({
      queryKey: intelligenceKeys.segmentExplain(segmentId),
      queryFn: () => segmentRulesService.explainSegment(segmentId),
      enabled: segmentId.length > 0,
      ...NO_RETRY,
    }),
  segmentProfiles: (segmentId: string, page: IntelligencePageParams) =>
    queryOptions({
      queryKey: intelligenceKeys.segmentProfiles(segmentId, page),
      queryFn: () => intelligenceService.getSegmentProfiles(segmentId, page),
      enabled: segmentId.length > 0,
      ...NO_RETRY,
    }),
  report: (reportId: string) =>
    queryOptions({
      queryKey: intelligenceKeys.report(reportId),
      queryFn: () => intelligenceService.getReport(reportId),
      enabled: reportId.length > 0,
      ...NO_RETRY,
    }),
  /** Read by the page (history icon count) and the chat tab: one request. */
  queryHistory: () =>
    queryOptions({
      queryKey: intelligenceKeys.queryHistory(),
      queryFn: async () => {
        const res = await intelligenceService.getQueryHistory();
        const items = Array.isArray(res)
          ? res
          : ((res as { items?: unknown[] }).items ?? []);
        return Array.isArray(items) ? items : [];
      },
      ...NO_RETRY,
    }),
  queryStarters: () =>
    queryOptions({
      queryKey: intelligenceKeys.queryStarters(),
      queryFn: () => intelligenceService.getQueryStarters(),
      ...NO_RETRY,
    }),
  queryReportData: (queryId: string) =>
    queryOptions({
      queryKey: intelligenceKeys.queryReportData(queryId),
      queryFn: () => intelligenceService.getQueryReportData(queryId),
      enabled: queryId.length > 0,
      ...NO_RETRY,
    }),
  queryStatus: (queryId: string | null) =>
    queryOptions({
      queryKey: intelligenceKeys.queryStatus(queryId),
      queryFn: async () =>
        queryId ? intelligenceService.getQueryStatus(queryId) : null,
      enabled: !!queryId,
      ...NO_RETRY,
    }),
  queryResults: (queryId: string | null, page: IntelligencePageParams) =>
    queryOptions({
      queryKey: intelligenceKeys.queryResults(queryId, page),
      queryFn: async () =>
        queryId ? intelligenceService.getQueryResults(queryId, page) : null,
      ...NO_RETRY,
    }),
  querySummary: (queryId: string | null) =>
    queryOptions({
      queryKey: intelligenceKeys.querySummary(queryId),
      queryFn: async () =>
        queryId ? intelligenceService.getQuerySummary(queryId) : null,
      ...NO_RETRY,
    }),
  enrichmentStatus: () =>
    queryOptions({
      queryKey: intelligenceKeys.enrichmentStatus(),
      queryFn: () => intelligenceService.getEnrichmentStatus(),
      ...NO_RETRY,
    }),
  /** Per-org NFT-enrichment switch; gate with `enabled` on the org id. */
  nftEnrichment: (orgId: string | null) =>
    queryOptions({
      queryKey: intelligenceKeys.nftEnrichment(orgId),
      queryFn: () => intelligenceService.getNftEnrichment(orgId ?? undefined),
      staleTime: 60_000,
    }),
};

export const intelligenceQueries = { ...segmentQueries, ...readQueries };
