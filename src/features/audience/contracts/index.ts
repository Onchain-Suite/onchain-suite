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
  ExportApproval,
  ExportRejection,
  ExportRequest,
  ExportRequestFilter,
  ExportRequestList,
  ExportRequestStatus,
  PendingExportStart,
} from "./export-requests";
export type { AudienceImportEstimate, ImportUpgradeCheckout } from "./imports";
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
