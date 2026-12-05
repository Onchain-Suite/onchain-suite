import { audienceExportsService } from "./audience-exports.service";
import { audienceImportsService } from "./audience-imports.service";
import { audienceProfileInsightsService } from "./audience-profile-insights.service";
import { audienceProfilesService } from "./audience-profiles.service";
import { audienceSegmentsService } from "./audience-segments.service";
import { audienceSuppressionsService } from "./audience-suppressions.service";
import { audienceSyncService } from "./audience-sync.service";
import { audienceTagsService } from "./audience-tags.service";

/**
 * Entry of the audience API. Transport is split by API family into the
 * sibling `audience-*.service.ts` files (shared request helpers in
 * `audience-request.ts`); this composes them so `audienceService.x(...)`
 * keeps working unchanged. Query keys and `queryOptions` live in
 * `audience.queries.ts`; wire types in `./contracts`. Everything the old
 * single-file service exported is re-exported below.
 */
export const audienceService = {
  ...audienceProfilesService,
  ...audienceProfileInsightsService,
  ...audienceSegmentsService,
  ...audienceTagsService,
  ...audienceImportsService,
  ...audienceExportsService,
  ...audienceSuppressionsService,
  ...audienceSyncService,
};

export { audienceKeys, audienceQueries } from "./audience.queries";
export { TagBacksListsError } from "./audience-tags.service";
export type {
  AudienceAttributeKey,
  AudienceAttributeValue,
  AudienceAttributeValuesResponse,
  AudienceChannels,
  AudienceExportJobStatus,
  AudienceHealthFactor,
  AudienceImportEstimate,
  AudienceImportExportFormat,
  AudienceImportIssue,
  AudienceImportJobStatus,
  AudienceImportPlatform,
  AudienceImportPreset,
  AudienceImportReport,
  AudienceImportReportBucket,
  AudienceJobState,
  AudienceOnchain,
  AudienceOverview,
  AudienceProfile,
  AudienceProfileActivityEvent,
  AudienceProfileActivityPage,
  AudienceProfileChurn,
  AudienceProfileContractActivity,
  AudienceProfileContractActivityResponse,
  AudienceProfileDappStats,
  AudienceProfileEmailEvent,
  AudienceProfileEmailPage,
  AudienceProfileHealth,
  AudienceProfileTransaction,
  AudienceProfileWallet,
  AudienceSegment,
  AudienceSegmentDetail,
  AudienceSegmentMember,
  AudienceSuppression,
  AudienceSuppressionsResponse,
  AudienceSyncStatus,
  AudienceTag,
  DeleteSegmentResult,
  DeleteTagResult,
  EmailDomainSummary,
  ImportUpgradeCheckout,
  ListProfilesParams,
  SuppressionReason,
  TagBackedList,
  WalletOnchainSummaryEntry,
  WalletOnchainSummaryMap,
  WalletProtocolChip,
  WalletTokenChip,
} from "./contracts";
export { normalizeImportPresets } from "./utils/import-presets";
