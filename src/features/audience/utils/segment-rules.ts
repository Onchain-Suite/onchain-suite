import { isJsonObject } from "@/lib/utils";

import type {
  SegmentRuleErrorWire,
  SegmentRules,
  SegmentRulesErrorCode,
} from "../contracts/segment-rules";
import type {
  ConditionNode,
  ContactCondition,
} from "@/features/automation/contracts/conditions";
import type { ContactFieldDefinition } from "@/features/automation/contracts/contact-fields";
import type { ConditionIssue } from "@/features/automation/utils/conditions/condition-issues";
import {
  FIELD_OP_LABELS,
  isValuelessFieldOp,
} from "@/features/automation/utils/conditions/field-operators";

/*
 * Pure helpers for rule-based lists: reading `criteria.rules` off a list,
 * reading the backend's errors, and saying a rule in words for the read-only
 * view. No React, no network.
 */

const isNode = (v: unknown): v is ConditionNode =>
  isJsonObject(v) &&
  (Array.isArray(v.all) ||
    Array.isArray(v.any) ||
    v.kind === "field" ||
    v.kind === "event");

/** The list's rules, or null for a hand-managed (tag-backed) list. */
export const segmentRulesOf = (segment: {
  criteria?: unknown;
}): SegmentRules | null => {
  const criteria = isJsonObject(segment.criteria) ? segment.criteria : null;
  const rules = criteria?.rules;
  return isNode(rules) ? rules : null;
};

export const isRuleSegment = (segment: { criteria?: unknown }): boolean =>
  segmentRulesOf(segment) !== null;

/** What a failed segment call told us, read off the HTTP error. */
export interface SegmentRulesErrorInfo {
  status: number | null;
  code: SegmentRulesErrorCode | string | null;
  message: string | null;
  errors: SegmentRuleErrorWire[];
}

const toRuleErrors = (v: unknown): SegmentRuleErrorWire[] =>
  Array.isArray(v)
    ? v.flatMap((e) =>
        isJsonObject(e) && typeof e.code === "string"
          ? [
              {
                code: e.code,
                path: typeof e.path === "string" ? e.path : "",
                message:
                  typeof e.message === "string" && e.message
                    ? e.message
                    : "This rule is not valid.",
              },
            ]
          : []
      )
    : [];

/**
 * Read an axios-shaped error, or an Error whose `cause` is one. Domain fields
 * may sit at the body root (Nest's default) or under `error` (the app
 * envelope), so both are checked, nested first.
 */
export const readSegmentRulesError = (e: unknown): SegmentRulesErrorInfo => {
  const source =
    e instanceof Error && isJsonObject(e.cause) && "response" in e.cause
      ? e.cause
      : e;
  const response =
    isJsonObject(source) && isJsonObject(source.response)
      ? source.response
      : null;
  const status = typeof response?.status === "number" ? response.status : null;
  const body = isJsonObject(response?.data) ? response.data : {};
  const nested = isJsonObject(body.error) ? body.error : {};
  const pick = (k: string): unknown => nested[k] ?? body[k];
  const details = isJsonObject(nested.details) ? nested.details : {};
  const code = pick("code") ?? (isJsonObject(e) ? e.code : undefined);
  const message = pick("message");
  return {
    status,
    code: typeof code === "string" ? code : null,
    message: typeof message === "string" ? message : null,
    errors: toRuleErrors(pick("errors") ?? details.errors),
  };
};

/**
 * `SEGMENT_RULES_INVALID` errors as editor issues. Paths are already relative
 * to the rules root, which is what `ConditionEditor` assigns to rows.
 */
export const ruleIssuesOf = (info: SegmentRulesErrorInfo): ConditionIssue[] =>
  info.code === "SEGMENT_RULES_INVALID"
    ? info.errors.map((err) => ({
        severity: "error",
        code: err.code,
        message: err.message,
        path: err.path,
      }))
    : [];

/** True when the backend refused a hand edit because the list has rules. */
export const isRuleBasedRefusal = (e: unknown): boolean =>
  readSegmentRulesError(e).code === "SEGMENT_IS_RULE_BASED";

/** Plain-language sentence for a failed segment write that is not per-row. */
export const segmentRulesErrorMessage = (
  info: SegmentRulesErrorInfo
): string => {
  if (info.code === "SEGMENT_RULES_INVALID")
    return "Some rules need fixing. Check the highlighted rows.";
  if (info.code === "SEGMENT_IS_RULE_BASED")
    return "This list picks its own contacts from its rules, so contacts can't be added or removed by hand.";
  if (info.status === 403)
    return "Only owners, admins and editors can change a list's rules.";
  if (info.status === 404)
    return "Rule-based lists aren't available on this workspace yet.";
  return info.message ?? "Something went wrong. Try again.";
};

const leafComplete = (leaf: ContactCondition): boolean => {
  if (leaf.kind === "event") return leaf.event.trim() !== "";
  if (leaf.key.trim() === "") return false;
  if (isValuelessFieldOp(leaf.op)) return true;
  const v = leaf.value;
  return v !== undefined && !(Array.isArray(v) && v.length === 0);
};

const childrenOf = (node: ConditionNode): ConditionNode[] | null =>
  "all" in node ? node.all : "any" in node ? node.any : null;

/**
 * True when every rule names its field or event and has a value where its
 * operator needs one. A wrong value (text in a number field) still counts as
 * complete: that is the backend's to name, on its row.
 */
export const isRulesComplete = (rules: SegmentRules): boolean => {
  const children = childrenOf(rules);
  if (children === null) return leafComplete(rules as ContactCondition);
  return children.length > 0 && children.every(isRulesComplete);
};

/* ------------------------------------------------------------------ */
/* Saying a rule in words (read-only view)                             */
/* ------------------------------------------------------------------ */

const valueWords = (value: unknown): string =>
  Array.isArray(value) ? value.map(String).join(", ") : String(value);

/** One rule as a sentence: "Points is more than 500". */
export const describeCondition = (
  leaf: ContactCondition,
  fields: readonly ContactFieldDefinition[]
): string => {
  if (leaf.kind === "event") {
    const did = leaf.op === "happened" ? "did" : "did not do";
    const when =
      leaf.since === "entry"
        ? "since they entered"
        : `in the last ${leaf.since.days} day${leaf.since.days === 1 ? "" : "s"}`;
    const filters = (leaf.where ?? [])
      .map(
        (w) =>
          `${w.path} ${w.op.replace(/_/g, " ")}${w.value === undefined ? "" : ` ${valueWords(w.value)}`}`
      )
      .join(" and ");
    return `${did} ${leaf.event} ${when}${filters ? `, where ${filters}` : ""}`;
  }
  const label = fields.find((f) => f.key === leaf.key)?.label ?? leaf.key;
  const op = FIELD_OP_LABELS[leaf.op] ?? leaf.op;
  return leaf.value === undefined
    ? `${label} ${op}`
    : `${label} ${op} ${valueWords(leaf.value)}`;
};

/** A rules tree as nested lines for the read-only view. */
export interface RuleLine {
  /** Where the line sits in the tree (`""`, `all[1]`); unique, so a key. */
  path: string;
  depth: number;
  /** A group heading ("All of these:") rather than a rule. */
  heading: boolean;
  text: string;
}

const groupOf = (
  node: ConditionNode
): { mode: "all" | "any"; children: ConditionNode[] } | null =>
  "all" in node
    ? { mode: "all", children: node.all }
    : "any" in node
      ? { mode: "any", children: node.any }
      : null;

const MODE_WORDS = {
  all: "All of these",
  any: "Any of these",
} as const;

export const describeRules = (
  rules: SegmentRules,
  fields: readonly ContactFieldDefinition[],
  depth = 0,
  path = ""
): RuleLine[] => {
  const group = groupOf(rules);
  if (!group)
    return [
      {
        path,
        depth,
        heading: false,
        text: describeCondition(rules as ContactCondition, fields),
      },
    ];
  return [
    { path, depth, heading: true, text: `${MODE_WORDS[group.mode]}:` },
    ...group.children.flatMap((c, i) =>
      describeRules(
        c,
        fields,
        depth + 1,
        `${path ? `${path}.` : ""}${group.mode}[${i}]`
      )
    ),
  ];
};

/* ------------------------------------------------------------------ */
/* Starting points                                                     */
/* ------------------------------------------------------------------ */

/**
 * "Over 500 points and not in Discord". Uses the workspace's own field keys
 * when it has them (a number field named like points, a boolean like
 * discord), else the Discord member sync's system key, which is readable in
 * rules. Null when there is no points-like field to anchor it.
 */
export const pointsNotInDiscordExample = (
  fields: readonly ContactFieldDefinition[]
): SegmentRules | null => {
  const points = fields.find(
    (f) => f.type === "number" && /points?/i.test(`${f.key} ${f.label}`)
  );
  if (!points) return null;
  const discord = fields.find(
    (f) => f.type === "boolean" && /discord/i.test(`${f.key} ${f.label}`)
  );
  return {
    all: [
      { kind: "field", key: points.key, op: "gt", value: 500 },
      discord
        ? { kind: "field", key: discord.key, op: "is_false" }
        : { kind: "field", key: "discordUserId", op: "not_exists" },
    ],
  };
};
