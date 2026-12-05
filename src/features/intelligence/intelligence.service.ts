import { intelligenceAgentService } from "./intelligence-agent.service";
import { intelligenceEnrichmentService } from "./intelligence-enrichment.service";
import { intelligenceQueryService } from "./intelligence-query.service";
import { intelligenceReportsService } from "./intelligence-reports.service";
import { intelligenceSegmentsService } from "./intelligence-segments.service";
import { intelligenceStreamService } from "./intelligence-stream.service";

export type {
  AssistantReply,
  IntelligenceAgentCallOptions,
  IntelligenceAgentCatalogResponse,
  IntelligenceAgentPlanResponse,
  IntelligenceAgentQueryBody,
  IntelligenceAgentQueryResponse,
  IntelligenceAgentReadResourceBody,
  IntelligenceAgentReadResourceResponse,
  IntelligenceAgentResource,
  IntelligenceAgentResourcesResponse,
  IntelligenceAgentRunBody,
  IntelligenceAgentRunResponse,
  IntelligenceAgentStep,
  IntelligenceAgentStreamEvent,
  IntelligenceAgentStreamTransport,
  IntelligenceAgentStructuredResult,
  IntelligenceAgentStructuredResultKind,
  IntelligenceAgentTool,
  IntelligenceAgentToolsResponse,
  IntelligenceAgentWalletDataBody,
  IntelligenceCampaignFromQueryResponse,
  IntelligenceContactsEnrichmentEnqueueResponse,
  IntelligenceCreditMeter,
  IntelligenceEnrichmentStatus,
  IntelligenceEnrichProtocolResponse,
  IntelligenceFetchStreamOptions,
  IntelligenceGenerateSqlResponse,
  IntelligenceMetricsResponse,
  IntelligenceProposedAction,
  IntelligenceProtocolRegistryEntry,
  IntelligenceProtocolRegistryListResponse,
  IntelligenceQueryCacheDetailResponse,
  IntelligenceQueryCacheListResponse,
  IntelligenceQueryHistoryItem,
  IntelligenceQueryReportChart,
  IntelligenceQueryReportDataResponse,
  IntelligenceQueryReportStat,
  IntelligenceQueryResultColumn,
  IntelligenceQueryResultsResponse,
  IntelligenceQueryRunResponse,
  IntelligenceQuerySaveResponse,
  IntelligenceQueryStarter,
  IntelligenceQueryStartersResponse,
  IntelligenceQueryStatus,
  IntelligenceQueryStatusResponse,
  IntelligenceQuerySuggestion,
  IntelligenceQuerySuggestionRequest,
  IntelligenceQuerySuggestionsAnalyticsResponse,
  IntelligenceQuerySuggestionsResponse,
  IntelligenceQuerySuggestionTrackRequest,
  IntelligenceQuerySuggestionTrackResponse,
  IntelligenceQuerySummaryResponse,
  IntelligenceQueryValidateResponse,
  IntelligenceReportColumnType,
  IntelligenceReportsListResponse,
  IntelligenceRequestOptions,
  IntelligenceRunToolResponse,
  IntelligenceSchemaResponse,
  IntelligenceSegment,
  IntelligenceSegmentFromQueryResponse,
  IntelligenceSegmentProfilesResponse,
  IntelligenceSegmentsListResponse,
  IntelligenceSegmentsMetricsResponse,
  IntelligenceStreamOptions,
  IntelligenceStreamOptionsBase,
  IntelligenceWalletBatchEnrichmentResponse,
  IntelligenceWalletEnrichmentEnqueueResponse,
  IntelligenceWalletEnrichmentMetricsResponse,
} from "./contracts";
export { intelligenceKeys, intelligenceQueries } from "./intelligence.queries";
export {
  request as intelligenceRequest,
  requestEnvelope as intelligenceRequestEnvelope,
} from "./intelligence-http";

/**
 * Entry of the intelligence API: composes the per-family service objects so
 * `intelligenceService.x(...)` keeps working for every caller (and stays
 * mockable as one object in tests).
 */
export const intelligenceService = {
  ...intelligenceAgentService,
  ...intelligenceStreamService,
  ...intelligenceQueryService,
  ...intelligenceEnrichmentService,
  ...intelligenceSegmentsService,
  ...intelligenceReportsService,
};
