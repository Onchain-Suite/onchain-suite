import { isJsonObject } from "@/lib/utils";

import type {
  SegmentMetric,
  SegmentMetricOp,
  SegmentMetricRule,
  SegmentReachable,
  SegmentRuleLeaf,
  SegmentRules,
} from "../contracts/segment-rules";

/**
 * Pure helpers for the Intelligence segment builder and saved-segment list.
 *
 * The builder edits rows (field, operator, value) and saves the CANONICAL
 * rule tree: `{ all | any: [{ kind: "metric", metric, op, value }] }`. One
 * model for every writer; the backend validates and stores exactly this.
 */

export interface Rule {
  id: string;
  /** A canonical metric name. */
  field: string;
  /** A canonical metric operator. */
  operator: string;
  value: string;
}

export interface SavedSegment {
  id: string;
  name: string;
  size: number | null;
  /** Members reachable per channel, null when the backend could not count. */
  reachable: SegmentReachable | null;
  /** Why the stored rules select nobody (e.g. an unsupported rule), or null. */
  rulesProblem: string | null;
  updatedAt?: string;
  description?: string;
}

export const truncateMiddle = (text: string, head = 6, tail = 4): string =>
  text.length <= head + tail + 1
    ? text
    : `${text.slice(0, head)}…${text.slice(-tail)}`;

/** Labels carry the unit the backend compares in. */
export const FIELDS: { value: SegmentMetric; label: string }[] = [
  { value: "portfolio_value_usd", label: "Portfolio value (USD)" },
  { value: "last_active_at", label: "Last active" },
  { value: "transaction_count_90d", label: "Transactions (last 90 days)" },
  { value: "email_opens", label: "Email opens (count)" },
  { value: "inapp_opens", label: "In-app opens (count)" },
  { value: "token_count", label: "Tokens held (count)" },
];

/**
 * "Is known" / "is unknown" sit beside the comparisons because a wallet we
 * have not priced or enriched is neither under nor over any threshold. It
 * matches only when the rule asks for unknown values.
 */
const PRESENCE_OPERATORS: { value: SegmentMetricOp; label: string }[] = [
  { value: "is_known", label: "is known" },
  { value: "is_unknown", label: "is unknown" },
];
export const NUMERIC_OPERATORS: { value: SegmentMetricOp; label: string }[] = [
  { value: "gt", label: "is greater than" },
  { value: "gte", label: "is at least" },
  { value: "lt", label: "is less than" },
  { value: "lte", label: "is at most" },
  { value: "eq", label: "equals" },
  ...PRESENCE_OPERATORS,
];
export const RECENCY_OPERATORS: { value: SegmentMetricOp; label: string }[] = [
  { value: "within_days", label: "is within (days)" },
  ...PRESENCE_OPERATORS,
];

const isMetric = (v: unknown): v is SegmentMetric =>
  FIELDS.some((f) => f.value === v);

export const operatorsForField = (field: string) =>
  field === "last_active_at" ? RECENCY_OPERATORS : NUMERIC_OPERATORS;

/** Operators that take no value. */
export const isPresenceOperator = (op: string): boolean =>
  op === "is_known" || op === "is_unknown";

const MAX_RULES = 20;
const MAX_DAYS = 3650;

// Rule values are free text ("10", "7 days", "1,000") but the API needs
// numbers, so pull the leading number out. Null for empty/non-numeric input.
export const toNumericValue = (raw: string): number | null => {
  const found = raw.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
  if (!found) return null;
  const n = Number(found[0]);
  return Number.isFinite(n) ? n : null;
};

/** One row as a canonical leaf, or why it cannot be one. */
export const toMetricRule = (
  rule: Rule
): { ok: true; rule: SegmentMetricRule } | { ok: false; error: string } => {
  if (!isMetric(rule.field)) return { ok: false, error: "needs a field" };
  const op = operatorsForField(rule.field).find(
    (o) => o.value === rule.operator
  )?.value;
  if (!op) return { ok: false, error: "needs an operator" };
  if (isPresenceOperator(op)) {
    return { ok: true, rule: { kind: "metric", metric: rule.field, op } };
  }
  const value = toNumericValue(rule.value);
  if (value === null) return { ok: false, error: "needs a number" };
  if (op === "within_days") {
    const days = Math.floor(value);
    if (days < 1 || days > MAX_DAYS) {
      return { ok: false, error: `needs 1 to ${MAX_DAYS} days` };
    }
    return {
      ok: true,
      rule: { kind: "metric", metric: rule.field, op, value: days },
    };
  }
  if (value < 0) return { ok: false, error: "cannot be negative" };
  // `-0` would serialise as 0 anyway; normalise so equality checks agree.
  const clean = value === 0 ? 0 : value;
  return {
    ok: true,
    rule: { kind: "metric", metric: rule.field, op, value: clean },
  };
};

/**
 * The rows as a canonical rule tree. Every row must be complete: an
 * incomplete row is an error naming it, never skipped, because dropping a
 * row from an "all" group would widen the segment.
 */
export const toCanonicalRules = (
  match: "AND" | "OR",
  rows: Rule[]
): { ok: true; rules: SegmentRules } | { ok: false; error: string } => {
  if (rows.length === 0) return { ok: false, error: "Add at least one rule" };
  if (rows.length > MAX_RULES) {
    return { ok: false, error: `A segment has at most ${MAX_RULES} rules` };
  }
  const leaves: SegmentMetricRule[] = [];
  for (const [i, row] of rows.entries()) {
    const res = toMetricRule(row);
    if (!res.ok) return { ok: false, error: `Rule ${i + 1} ${res.error}` };
    leaves.push(res.rule);
  }
  return {
    ok: true,
    rules: match === "OR" ? { any: leaves } : { all: leaves },
  };
};

export const newRule = (
  field = "portfolio_value_usd",
  operator = "gt",
  value = ""
): Rule => ({
  id: crypto.randomUUID(),
  field,
  operator,
  value,
});

const isMetricLeaf = (n: unknown): n is SegmentMetricRule =>
  isJsonObject(n) && n.kind === "metric" && isMetric(n.metric);

/**
 * A canonical tree back into builder rows, for rules the agent generated.
 * Null when the tree is not a flat group of metric rules (nested groups,
 * field or event rules): the builder cannot edit those without losing part
 * of them, so it says so instead of showing a narrower version.
 */
export const fromCanonicalRules = (
  rules: SegmentRules | null
): { match: "AND" | "OR"; rows: Rule[] } | null => {
  if (!rules || !isJsonObject(rules)) return null;
  let match: "AND" | "OR" = "AND";
  let leaves: unknown[];
  if ("all" in rules && Array.isArray(rules.all)) leaves = rules.all;
  else if ("any" in rules && Array.isArray(rules.any)) {
    match = "OR";
    leaves = rules.any;
  } else leaves = [rules];
  if (leaves.length === 0 || !leaves.every(isMetricLeaf)) return null;
  return {
    match,
    rows: leaves.map((l) =>
      newRule(
        l.metric,
        l.op,
        typeof l.value === "number" ? String(l.value) : ""
      )
    ),
  };
};

const METRIC_LABEL = new Map<string, string>(
  FIELDS.map((f) => [f.value, f.label])
);
const OP_LABEL = new Map<string, string>(
  [...NUMERIC_OPERATORS, ...RECENCY_OPERATORS].map((o) => [o.value, o.label])
);

/** A rule in words: "Portfolio value (USD) is at least 1000". */
export const describeRule = (rule: SegmentRuleLeaf): string => {
  if (rule.kind !== "metric") {
    const key =
      typeof rule.key === "string"
        ? rule.key
        : typeof rule.name === "string"
          ? rule.name
          : "";
    return `${rule.kind === "event" ? "Event" : "Field"} ${key}`.trim();
  }
  const m = rule as SegmentMetricRule;
  const metric = METRIC_LABEL.get(m.metric) ?? m.metric;
  const op = OP_LABEL.get(m.op) ?? m.op;
  return m.value === undefined
    ? `${metric} ${op}`
    : `${metric} ${op} ${m.value}`;
};

const toReachable = (raw: unknown): SegmentReachable | null => {
  if (!isJsonObject(raw)) return null;
  return typeof raw.email === "number" && typeof raw.push === "number"
    ? { email: raw.email, push: raw.push }
    : null;
};

export const extractSegments = (res: unknown): SavedSegment[] => {
  const root: unknown = Array.isArray(res)
    ? res
    : isJsonObject(res)
      ? (res.items ?? res.segments ?? res.data ?? [])
      : [];
  const list = Array.isArray(root) ? root : [];
  return list
    .map((raw): SavedSegment | null => {
      if (!isJsonObject(raw)) return null;
      const id =
        (typeof raw.id === "string" && raw.id) ||
        (typeof raw.segmentId === "string" && raw.segmentId) ||
        "";
      if (!id) return null;
      const size =
        raw.size === null
          ? null
          : typeof raw.size === "number"
            ? raw.size
            : typeof raw.matchCount === "number"
              ? raw.matchCount
              : null;
      return {
        id,
        name: (typeof raw.name === "string" && raw.name) || "Untitled segment",
        size,
        reachable: toReachable(raw.reachable),
        rulesProblem:
          typeof raw.rulesProblem === "string" ? raw.rulesProblem : null,
        updatedAt:
          (typeof raw.updatedAt === "string" && raw.updatedAt) ||
          (typeof raw.lastUsedAt === "string" && raw.lastUsedAt) ||
          undefined,
        description:
          typeof raw.description === "string" ? raw.description : undefined,
      };
    })
    .filter((s): s is SavedSegment => s !== null);
};

/** Paging metadata of `GET /intelligence/segments`, or null when absent. */
export const extractSegmentsPage = (
  res: unknown
): { totalItems: number; hasNextPage: boolean } | null => {
  if (!isJsonObject(res) || !isJsonObject(res.meta)) return null;
  const { totalItems, hasNextPage } = res.meta;
  return typeof totalItems === "number" && typeof hasNextPage === "boolean"
    ? { totalItems, hasNextPage }
    : null;
};
