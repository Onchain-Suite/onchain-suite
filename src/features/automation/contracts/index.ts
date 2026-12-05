// Backend contracts of this feature, types only (CLAUDE.md Section 15.2).
// Import as `@/automation/contracts`; add a file's types here when you add it.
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
  AutomationGoalReport,
  AutomationStatsOverview,
  EmailKind,
  EmailKindCounts,
  EntryEventScope,
  EntryFacets,
  EntryGroupBy,
  EntryListItem,
  EntryListMeta,
  EntryListQuery,
  SplitRecommendation,
  SplitRecommendationStatus,
  SplitReport,
  SplitVariantReport,
  SplitWinnerMetric,
  StatsTimeSeriesParams,
} from "./stats";
export type {
  AutomationSunsetSetting,
  UpdateAutomationSunsetBody,
} from "./sunset";
