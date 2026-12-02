import type { ConditionNode } from "@/features/automation/contracts/conditions";

/**
 * Rule-based lists (onchain-backend `src/modules/segment-rules/API.md`,
 * staging 2026-12). A list is still an `AudienceSegment`; `criteria.rules`
 * makes it one whose members are whoever matches, computed by the server.
 *
 * Types only.
 */

/**
 * `criteria.rules`: the same `ConditionNode` journeys use. Segment-specific:
 * an event rule needs `since: { days: 1..365 }`; `"entry"` is rejected with
 * `EVENT_SINCE_INVALID`. Negations (`neq`, `not_in`, `is_false`) also match
 * contacts with no value, unlike in journeys.
 */
export type SegmentRules = ConditionNode;

/**
 * The criteria keys this feature reads or writes. Other keys (`tagIds`,
 * `minScore`, `hasWalletAddress`, `contactIds`, `wallets`) are ANDed with
 * `rules` server-side and are left alone here.
 */
export interface SegmentRulesCriteria {
  rules?: SegmentRules | null;
  [key: string]: unknown;
}

/** Contacts the list can reach, per channel. */
export interface SegmentReachableCounts {
  email: number;
  push: number;
}

/** `POST /audience/segments/preview` body. */
export interface SegmentPreviewRequest {
  criteria: SegmentRulesCriteria;
}

/** `POST /audience/segments/preview` 200: the count a send would reach. */
export interface SegmentPreviewResult {
  count: number;
  reachable: SegmentReachableCounts;
}

/** `PUT /audience/segments/:id/rules` body. `null` makes it hand-managed. */
export interface PutSegmentRulesRequest {
  rules: SegmentRules | null;
}

/** `PUT /audience/segments/:id/rules` 200. */
export interface PutSegmentRulesResult extends SegmentPreviewResult {
  id: string;
  criteria: SegmentRulesCriteria;
}

/** `POST /audience/segments` with rules. */
export interface CreateRuleSegmentRequest {
  name: string;
  criteria: { rules: SegmentRules };
}

/**
 * One entry of `400 SEGMENT_RULES_INVALID`. Codes are the journey condition
 * codes (`CONDITION_*`, `FIELD_*`, `EVENT_*`); `path` is relative to the
 * rules root, e.g. `all[0].value`.
 */
export interface SegmentRuleErrorWire {
  code: string;
  path: string;
  message: string;
}

export type SegmentRulesErrorCode =
  /** create, preview, PUT rules: the tree did not validate. Carries `errors`. */
  | "SEGMENT_RULES_INVALID"
  /** POST/DELETE members on a list that has rules. */
  | "SEGMENT_IS_RULE_BASED";
