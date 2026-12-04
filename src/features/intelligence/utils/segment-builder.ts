import { isJsonObject } from "@/lib/utils";

/** Pure helpers for the Intelligence segment builder and saved-segment list. */

export interface Rule {
  id: string;
  field: string;
  operator: string;
  value: string;
}

export interface SavedSegment {
  id: string;
  name: string;
  size: number | null;
  updatedAt?: string;
  description?: string;
}

export const truncateMiddle = (text: string, head = 6, tail = 4): string =>
  text.length <= head + tail + 1
    ? text
    : `${text.slice(0, head)}…${text.slice(-tail)}`;

/**
 * Labels carry the unit the backend compares in (segment-fields.ts):
 * wallet_balance is portfolio_value_usd, transaction_count is the 90-day count.
 */
export const FIELDS: { value: string; label: string }[] = [
  { value: "wallet_balance", label: "Portfolio value (USD)" },
  { value: "last_active", label: "Last active" },
  { value: "transaction_count", label: "Transactions (last 90 days)" },
  { value: "email_opened", label: "Email opens (count)" },
  { value: "inapp_opened", label: "In-app opens (count)" },
  { value: "token_held", label: "Tokens held (count)" },
];

// The backend only accepts numeric operators on count/amount fields and the
// recency operator on `last_active`; any other combo 400s. Offer operators
// per field so the builder can only produce valid rules.
export const NUMERIC_OPERATORS: { value: string; label: string }[] = [
  { value: "gt", label: "is greater than" },
  { value: "lt", label: "is less than" },
  { value: "eq", label: "equals" },
];
export const RECENCY_OPERATORS: { value: string; label: string }[] = [
  { value: "within", label: "is within" },
];
export const FIELD_KIND: Record<string, "numeric" | "recency"> = {
  wallet_balance: "numeric",
  transaction_count: "numeric",
  token_held: "numeric",
  email_opened: "numeric",
  inapp_opened: "numeric",
  last_active: "recency",
};
export const operatorsForField = (field: string) =>
  FIELD_KIND[field] === "recency" ? RECENCY_OPERATORS : NUMERIC_OPERATORS;

// Rule values are free text ("10", "7 days") but the API needs numbers, so pull
// the leading number out. Returns null for empty/non-numeric input.
export const toNumericValue = (raw: string): number | null => {
  const found = raw.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
  if (!found) return null;
  const n = Number(found[0]);
  return Number.isFinite(n) ? n : null;
};

export const buildConditions = (
  rs: Rule[]
): { field: string; operator: string; value: number }[] =>
  rs
    .map((r) => {
      const value = toNumericValue(r.value);
      return value === null
        ? null
        : { field: r.field, operator: r.operator, value };
    })
    .filter(
      (c): c is { field: string; operator: string; value: number } => c !== null
    );

export const newRule = (
  field = "wallet_balance",
  operator = "gt",
  value = ""
): Rule => ({
  id: crypto.randomUUID(),
  field,
  operator,
  value,
});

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
