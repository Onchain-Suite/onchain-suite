/**
 * The shared contact condition, as the backend stores and validates it
 * (onchain-backend `src/automations/conditions/contact-condition.ts` and
 * `src/automations/API.md`, staging 2026-12). One shape for the journey goal,
 * exit rules and, from the next wave, branch conditions and segment rules.
 *
 * Types only: the limits are mirrored as literal types so a reviewer can diff
 * them against the backend without reading UI code.
 */

/** Operators on a contact field (`contacts.metadata[key]`). */
export type FieldOp =
  | "eq"
  | "neq"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "in"
  | "not_in"
  | "contains"
  | "exists"
  | "not_exists"
  | "is_true"
  | "is_false"
  | "before"
  | "after";

export type EventOp = "happened" | "not_happened";

/** Payload filter operators: the same set the trigger filters use. */
export type EventWhereOp =
  | "eq"
  | "neq"
  | "in"
  | "contains"
  | "exists"
  | "any_of"
  | "gte"
  | "gt"
  | "lte"
  | "lt";

/** A comparable value. Lists are only valid for `in` / `not_in` / `any_of`. */
export type ConditionValue = string | number | boolean | (string | number)[];

export interface FieldCondition {
  kind: "field";
  /** A key of `contacts.metadata`, 1-64 chars of `[A-Za-z0-9_.:-]`. */
  key: string;
  op: FieldOp;
  /** Absent for `exists`, `not_exists`, `is_true`, `is_false`. */
  value?: ConditionValue;
}

export interface EventWhere {
  /** Dotted path into the event payload, e.g. `stamp.tier`. */
  path: string;
  op: EventWhereOp;
  value?: ConditionValue;
}

/** `"entry"` = since the contact entered the journey; `days` is 1-365. */
export type EventSince = "entry" | { days: number };

export interface EventCondition {
  kind: "event";
  /** App-event name; the backend lower-cases it on parse. */
  event: string;
  op: EventOp;
  since: EventSince;
  /** At most 10 filters. */
  where?: EventWhere[];
}

export type ContactCondition = FieldCondition | EventCondition;

export interface AllGroup {
  all: ConditionNode[];
}

export interface AnyGroup {
  any: ConditionNode[];
}

/**
 * A leaf, or an `all`/`any` group. At most 2 group levels
 * (`{ all: [{ any: [leaf] }] }`) and 20 leaves in total.
 */
export type ConditionNode = ContactCondition | AllGroup | AnyGroup;

/**
 * `settings.goal`. A goal saved before 2026-11 has the legacy shape
 * `{ event, windowDays }`, which the backend reads as an event condition with
 * `exitOnConversion: false`; it is only rewritten when the user edits it.
 */
export interface GoalSettings {
  condition: ConditionNode;
  /** 1-90, default 30. */
  windowDays?: number;
  /** Omitted means true for this shape (the backend writes it at save). */
  exitOnConversion?: boolean;
}

export interface LegacyGoalSettings {
  event: string;
  windowDays?: number;
  exitOnConversion?: boolean;
}

/** The flow-level settings this contract adds beside reentry/frequencyCap. */
export interface GoalAndExitSettings {
  goal?: GoalSettings | LegacyGoalSettings;
  /** At most 10. */
  exitRules?: ConditionNode[];
}

/**
 * A goal/exit-rule issue from save, validate or publish
 * (`400 AUTOMATION_BUILDER_INVALID`). It carries `path` instead of `nodeId`,
 * e.g. `settings.goal.condition.all[1].value` or `settings.exitRules[2]`.
 * Codes are prefixed `GOAL_` or `EXIT_RULE_`; the `*_FIELD_UNDEFINED` and
 * `*_EVENT_INGEST_ONLY` warnings never block a save.
 */
export interface ConditionIssueWire {
  code: string;
  message: string;
  path: string;
}
