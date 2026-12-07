// Backend contracts of this feature, types only (CLAUDE.md Section 15.2).
// Import as `@/automation/contracts`; add a file's types here when you add it.
export type {
  AutomationBuilderResponse,
  AutomationWatchesResponse,
  AutomationWatchSkip,
  AutomationWatchTrigger,
  BuilderProjectContract,
  BuilderProjectContractsResponse,
  BuilderValidationIssue,
  DesignEmailContent,
  NodeEmailEditorSession,
} from "./builder";
export type {
  AllGroup,
  AnyGroup,
  ConditionIssueWire,
  ConditionNode,
  ConditionValue,
  ContactCondition,
  EventCondition,
  EventOp,
  EventSince,
  EventWhere,
  EventWhereOp,
  FieldCondition,
  FieldOp,
  GoalAndExitSettings,
  GoalSettings,
  LegacyGoalSettings,
} from "./conditions";
export type {
  ContactFieldDefinition,
  ContactFieldOption,
  ContactFieldsResponseWire,
  ContactFieldType,
} from "./contact-fields";
export type {
  ContractEventOption,
  ContractEventsResponse,
  ContractInterfaceEvent,
  ContractSuggestion,
  DiscoveredContract,
  PresetEventMatch,
  SubmitContractInterfaceParams,
  SubmitContractInterfaceResult,
  SubmittedInterface,
} from "./contract-events";
export type {
  AutomationsCountsResponse,
  AutomationsCreateBody,
  AutomationsCreateResponse,
  AutomationsListParams,
  AutomationsMetricsResponse,
  AutomationsSearchParams,
  AutomationsStatus,
  AutomationStatusUpdateBody,
  DescribeAutomationResponse,
} from "./crud";
export type {
  BranchConditionRule,
  BranchNodeData,
  CustomEventTriggerData,
  CustomEventTriggerFilter,
  FieldChangedTriggerData,
  FieldTriggerOp,
  LegacyBranchRule,
  WaitMode,
  WaitNodeData,
} from "./data-steps";
export type {
  EmailKind,
  EntryEventScope,
  EntryFacets,
  EntryGroupBy,
  EntryListItem,
  EntryListMeta,
  EntryListQuery,
} from "./entry-list";
export type {
  OnchainCatalogDefinition,
  OnchainCatalogResponse,
} from "./onchain-catalog";
export type {
  AutomationRuntimeTriggerResponse,
  EmailOpenedTriggerBody,
  FlowAnalytics,
  FlowAnalyticsNode,
  FormSubmittedTriggerBody,
  HealthThresholdTriggerBody,
  OnchainEventTriggerBody,
  RuntimeTriggerBase,
  SegmentTriggerBody,
} from "./runtime";
export type {
  SplitRecommendation,
  SplitRecommendationStatus,
  SplitReport,
  SplitVariantReport,
  SplitWinnerMetric,
} from "./split-stats";
export type {
  AutomationGoalReport,
  AutomationRevenueStats,
  AutomationStatsOverview,
  AutomationTimeSeriesPeriod,
  AutomationTimeSeriesPoint,
  AutomationTimeSeriesResponse,
  EmailKindCounts,
  MessageNodeStats,
  StatsTimeSeriesParams,
} from "./stats";
export type {
  AutomationSunsetSetting,
  UpdateAutomationSunsetBody,
} from "./sunset";
