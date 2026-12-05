// Backend contracts of this feature, types only (CLAUDE.md Section 15.2).
// Import as `@/intelligence/contracts`; add a file's types here when you add it.
export type {
  IntelligenceQueryReportChart,
  IntelligenceQueryReportDataResponse,
  IntelligenceQueryReportStat,
  IntelligenceReportColumnType,
} from "./query-report";
export type {
  SegmentExplainResponse,
  SegmentExplanation,
  SegmentMetric,
  SegmentMetricNumericOp,
  SegmentMetricOp,
  SegmentMetricPresenceOp,
  SegmentMetricRule,
  SegmentOtherRule,
  SegmentReachable,
  SegmentRuleExplanation,
  SegmentRuleLeaf,
  SegmentRules,
  SegmentRulesPreviewResponse,
} from "./segment-rules";
