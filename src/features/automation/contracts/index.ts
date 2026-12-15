// Backend contracts of this feature, types only (CLAUDE.md Section 15.2).
// Import as `@/automation/contracts`; add a file's types here when you add it.
export type {
  AutomationBuilderResponse,
  AutomationWatchesResponse,
  AutomationWatchTrigger,
  BuilderProjectContract,
  BuilderProjectContractsResponse,
  BuilderValidationIssue,
  DesignEmailContent,
  NodeEmailEditorSession,
} from "./builder";
export type {
  ConditionNode,
  ConditionValue,
  ContactCondition,
  EventCondition,
  EventOp,
  EventWhere,
  EventWhereOp,
  FieldCondition,
  FieldOp,
  GoalSettings,
} from "./conditions";
export type {
  ContactFieldDefinition,
  ContactFieldType,
} from "./contact-fields";
export type {
  ContractEventOption,
  ContractEventsResponse,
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
  AutomationStatusUpdateBody,
  DescribeAutomationResponse,
} from "./crud";
export type {
  CustomEventTriggerFilter,
  FieldChangedTriggerData,
  FieldTriggerOp,
  WaitMode,
} from "./data-steps";
export type {
  EmailKind,
  EntryEventScope,
  EntryFacets,
  EntryGroupBy,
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
  EmailKindCounts,
  MessageNodeStats,
} from "./stats";
export type { AutomationSunsetSetting } from "./sunset";
export type {
  AutomationTimeSeriesPeriod,
  AutomationTimeSeriesPoint,
  AutomationTimeSeriesResponse,
  StatsTimeSeriesParams,
  TimeSeriesRangeQuery,
  TrendKindSlice,
  TrendKindSplit,
} from "./time-series";
