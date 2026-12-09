// Backend contracts of this feature, types only (CLAUDE.md Section 15.2).
// Import as `@/audience/contracts`; add a file's types here when you add it.
export type {
  ConsentView,
  ContactConsent,
  ImportConsentDeclaration,
} from "./consent";
export type {
  ContactFieldDefinition,
  ContactFieldErrorCode,
  ContactFieldList,
  ContactFieldType,
  ContactFieldValue,
  ContactFieldValueError,
  ContactFieldValues,
  CreateContactFieldInput,
  ReorderContactFieldsInput,
  UpdateContactFieldInput,
  UpdateProfileFieldsInput,
  UpdateProfileFieldsResult,
} from "./contact-fields";
export type {
  ContractAbiSource,
  ContractExplorerDetail,
  ContractIndexEventCount,
  ContractIndexPhase,
  ContractIndexStartMode,
  ContractIndexView,
  ContractLookupErrorCode,
  CreateContractIndexInput,
  ExplorerEvent,
  ExplorerEventDescriptor,
  ExplorerEventInput,
  IndexableChain,
  ParsedAbi,
} from "./contract-index";
export type {
  ExportApproval,
  ExportRejection,
  ExportRequest,
  ExportRequestFilter,
  ExportRequestList,
  ExportRequestStatus,
  PendingExportStart,
} from "./export-requests";
export type {
  AudienceExportJobCreated,
  AudienceExportJobStatus,
  AudienceImportEstimate,
  AudienceImportExportFormat,
  AudienceImportIssue,
  AudienceImportJobCreated,
  AudienceImportJobStatus,
  AudienceImportPlatform,
  AudienceImportPreset,
  AudienceImportReport,
  AudienceImportReportBucket,
  AudienceJobCancelResult,
  AudienceJobState,
  CreateExportJobBody,
  CreateImportJobInput,
  EstimateImportInput,
  ImportUpgradeCheckout,
  ImportUpgradeCheckoutInput,
  ImportUploadInput,
} from "./imports";
export type { AudienceOverview, EmailDomainSummary } from "./overview";
export type {
  AudienceHealthFactor,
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
  AudienceProfileTransactionPage,
} from "./profile-insights";
export type {
  AudienceChannels,
  AudienceOnchain,
  AudienceProfile,
  AudienceProfileWallet,
  AudienceSuccessResult,
  DeleteAllProfilesResult,
  EnrichProfileBody,
  ListProfilesPage,
  ListProfilesParams,
  ListProfilesResponse,
  ProfileActivityParams,
  ProfileContractActivityParams,
  ProfileEmailParams,
  ProfileTransactionParams,
} from "./profiles";
export type {
  CreateRuleSegmentRequest,
  PutSegmentRulesRequest,
  PutSegmentRulesResult,
  SegmentPreviewRequest,
  SegmentPreviewResult,
  SegmentReachableCounts,
  SegmentRuleErrorWire,
  SegmentRules,
  SegmentRulesCriteria,
  SegmentRulesErrorCode,
} from "./segment-rules";
export type {
  AudiencePageParams,
  AudienceSearchParams,
  AudienceSegment,
  AudienceSegmentDetail,
  AudienceSegmentMember,
  AudienceSuppressionsParams,
  CreateSegmentBody,
  DeleteSegmentOptions,
  DeleteSegmentResult,
  SegmentMemberRemoveResult,
  SegmentMembersAddResult,
} from "./segments";
export type {
  AudienceSuppression,
  AudienceSuppressionsResponse,
  SuppressionReason,
} from "./suppressions";
export type { AudienceSyncStatus } from "./sync";
export type {
  AddProfileTagsBody,
  AudienceAttributeKey,
  AudienceAttributeValue,
  AudienceAttributeValuesResponse,
  AudienceTag,
  CreateTagBody,
  DeleteTagResult,
  TagBackedList,
} from "./tags";
export type {
  WalletOnchainSummaryEntry,
  WalletOnchainSummaryMap,
  WalletProtocolChip,
  WalletTokenChip,
} from "./wallet-summary";
