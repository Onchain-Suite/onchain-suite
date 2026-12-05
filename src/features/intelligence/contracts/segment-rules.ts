/**
 * Canonical segment rules (backend `src/modules/segment-rules`, types only).
 *
 * One rule model for every writer: the builder, the API, campaigns,
 * automations and the agent all store this tree. The builder's old
 * `{ match, conditions }` shape is translated by the backend only as a
 * migration step; the dashboard sends this shape.
 */

/** Wallet and engagement metrics a segment rule can ask about. */
export type SegmentMetric =
  | "portfolio_value_usd"
  | "transaction_count_90d"
  | "token_count"
  | "email_opens"
  | "inapp_opens"
  | "last_active_at";

export type SegmentMetricNumericOp = "gt" | "gte" | "lt" | "lte" | "eq";
export type SegmentMetricPresenceOp = "is_known" | "is_unknown";
export type SegmentMetricOp =
  SegmentMetricNumericOp | SegmentMetricPresenceOp | "within_days";

/**
 * A wallet-metric rule. Three-valued: a comparison matches wallets whose
 * value is KNOWN; `is_unknown` selects the rest of the wallet holders. A
 * contact without a wallet matches no metric rule.
 */
export interface SegmentMetricRule {
  kind: "metric";
  metric: SegmentMetric;
  op: SegmentMetricOp;
  /** Absent for `is_known` / `is_unknown`; whole days for `within_days`. */
  value?: number;
}

/** Field and event leaves exist too (journeys, API); the builder shows them read-only. */
export interface SegmentOtherRule {
  kind: "field" | "event";
  [key: string]: unknown;
}

export type SegmentRuleLeaf = SegmentMetricRule | SegmentOtherRule;

export type SegmentRules =
  SegmentRuleLeaf | { all: SegmentRules[] } | { any: SegmentRules[] };

/** Per-rule breakdown: why a segment has the members it has. */
export interface SegmentRuleExplanation {
  index: number;
  /** Position in the tree, e.g. `all[1]`. */
  path: string;
  rule: SegmentRuleLeaf;
  /** Contacts in the workspace this rule alone selects. */
  matched: number;
  /** Contacts this rule cannot judge (unknown value); null for event rules. */
  unknown: number | null;
}

export interface SegmentExplanation {
  combine: "all" | "any" | "single" | "none";
  rules: SegmentRuleExplanation[];
  /** Why the stored rules select nobody, or null. */
  rulesProblem: string | null;
}

/** `GET /audience/segments/:id/explain`. */
export interface SegmentExplainResponse extends SegmentExplanation {
  /** Members of the whole segment. */
  total: number;
}

/** Per-channel reachable members. */
export interface SegmentReachable {
  email: number;
  push: number;
}

/** `POST /audience/segments/preview` with `{ criteria: { rules } }`. */
export interface SegmentRulesPreviewResponse {
  count: number;
  reachable: SegmentReachable | null;
  /** Up to 10 member wallets. */
  sampleWallets: string[];
  explanation: SegmentExplanation | null;
}
