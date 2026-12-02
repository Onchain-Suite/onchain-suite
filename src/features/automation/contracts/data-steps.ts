import type { ConditionNode, EventWhere, EventWhereOp } from "./conditions";

/**
 * The journey steps that read the contact's own data, as the builder graph
 * stores them (onchain-backend `src/automations/API.md`, "Journeys on the
 * contact's own data", staging 2026-12; `catalog/data-node-schemas.ts`).
 * Saved through the same builder endpoints as every other node.
 *
 * Types only.
 */

/* ------------------------------------------------------------------ */
/* Trigger: field_changed                                              */
/* ------------------------------------------------------------------ */

/**
 * A TRANSITION, never a state: `crossed_above 1000` fires on 900 → 1100 and
 * not on 1100 → 1200. Equal to the threshold counts as above.
 */
export type FieldTriggerOp =
  | "changed"
  | "crossed_above"
  | "crossed_below"
  | "became"
  | "became_not"
  | "in"
  | "became_set"
  | "became_unset"
  | "increased"
  | "decreased";

/** The trigger node's `data` (`type: "field_changed"`). */
export interface FieldChangedTriggerData {
  /** A contact field key (`GET /contact-fields` → `fields[].key`). */
  key: string;
  op: FieldTriggerOp;
  /**
   * `crossed_above` / `crossed_below`: a number. `became` / `became_not`: one
   * plain value. `in`: a list of 1-500. Absent for the other ops.
   */
  value?: string | number | boolean | (string | number | boolean)[];
}

/* ------------------------------------------------------------------ */
/* Trigger: custom_event                                               */
/* ------------------------------------------------------------------ */

/** One payload filter on a custom-event trigger. Note `operator`, not `op`. */
export interface CustomEventTriggerFilter {
  /** Top-level property (`tier`) or dotted path (`stamp.tier`). */
  path: string;
  operator: EventWhereOp;
  value?: unknown;
}

/** The trigger node's `data` (`type: "custom_event"`). Blank `event` = any. */
export interface CustomEventTriggerData {
  event: string;
  eventNames?: string[];
  filters?: CustomEventTriggerFilter[];
}

/* ------------------------------------------------------------------ */
/* Branch                                                              */
/* ------------------------------------------------------------------ */

/**
 * A contact-condition rule: the same `ConditionNode` as goals and exit rules.
 * Rules are checked in order; the first that matches routes to `target`.
 */
export interface BranchConditionRule {
  label?: string;
  condition: ConditionNode;
  /** A node id. Required: `BRANCH_TARGET_MISSING` without it. */
  target: string;
}

/**
 * A rule saved before contact conditions: a FLAT key on the entry context,
 * kept with its quirks by the runtime. Read-only in the new UI.
 */
export interface LegacyBranchRule {
  field: string;
  operator: string;
  value?: unknown;
  target?: string;
}

export interface BranchNodeData {
  branches: (BranchConditionRule | LegacyBranchRule)[];
  /** Where anyone who matches no rule goes (a node id). */
  defaultTarget?: string;
}

/* ------------------------------------------------------------------ */
/* Wait                                                                */
/* ------------------------------------------------------------------ */

export type WaitMode = "duration" | "until_event";

/**
 * A wait's `data`. The builder writes the duration as `seconds` (plus a
 * readable `duration`, which the backend ignores). At most 365 days for a
 * timed wait and 90 days for a wait-until-event.
 *
 * Edges out of a wait-until-event: the one with `label: "timeout"` is the
 * "didn't happen in time" path; every other edge is the matched path. With no
 * matched edge a matched contact's journey ends; with no timeout edge a
 * timeout continues down the matched edges.
 */
export interface WaitNodeData {
  mode?: WaitMode;
  seconds?: number;
  duration?: string;
  /** Event to wait for: a custom event name or a built-in one. */
  waitFor?: string;
  /** Custom events only; `WAIT_FILTER_UNSUPPORTED` on a built-in event. */
  filter?: EventWhere[];
}
