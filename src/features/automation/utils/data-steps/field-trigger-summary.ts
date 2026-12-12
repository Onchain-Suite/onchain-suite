import type { FieldTriggerOp } from "@/automation/contracts";
import { asOp } from "@/automation/utils/data-steps/field-trigger-read";

const formatValue = (value: unknown): string => {
  if (typeof value === "number") return value.toLocaleString("en-US");
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "string") {
    const n = Number(value);
    return value.trim() !== "" && Number.isFinite(n)
      ? n.toLocaleString("en-US")
      : value.trim();
  }
  return "";
};

/** The verb phrase for a stored config ("crosses above 1,000"). */
const phrase = (op: FieldTriggerOp, value: unknown): string => {
  const v = formatValue(value);
  switch (op) {
    case "crossed_above":
      return v ? `crosses above ${v}` : "crosses above…";
    case "crossed_below":
      return v ? `crosses below ${v}` : "crosses below…";
    case "became":
      return v ? `becomes ${v}` : "becomes…";
    case "became_not":
      return v ? `stops being ${v}` : "stops being…";
    case "in": {
      const list = Array.isArray(value)
        ? value.map(formatValue).filter(Boolean)
        : [];
      return list.length
        ? `is set to one of ${list.join(", ")}`
        : "is set to one of…";
    }
    case "became_set":
      return "gets a value";
    case "became_unset":
      return "is cleared";
    case "increased":
      return "increases";
    case "decreased":
      return "decreases";
    case "changed":
      return "changes";
  }
};

export interface FieldTriggerSummaryParams {
  key?: unknown;
  op?: unknown;
  value?: unknown;
}

/**
 * One line for the node: "When points crosses above 1,000". "" when no field
 * is picked yet, so the card shows what is missing instead.
 */
export const fieldTriggerSummary = (
  data: FieldTriggerSummaryParams,
  fieldLabel?: string
): string => {
  const key = typeof data.key === "string" ? data.key.trim() : "";
  if (!key) return "";
  const op = asOp(data.op) ?? "changed";
  const name = fieldLabel?.trim() ? fieldLabel.trim() : key;
  return `When ${name} ${phrase(op, data.value)}`;
};

const NEEDS_VALUE: ReadonlySet<FieldTriggerOp> = new Set([
  "crossed_above",
  "crossed_below",
  "became",
  "became_not",
  "in",
]);

/** What the trigger still needs before it can publish, in the backend's codes. */
export const fieldTriggerSetupIssue = (
  data: FieldTriggerSummaryParams
): { code: string; message: string } | null => {
  const key = typeof data.key === "string" ? data.key.trim() : "";
  if (!key) {
    return { code: "FIELD_TRIGGER_KEY_MISSING", message: "Needs a field" };
  }
  const op = asOp(data.op);
  if (!op) {
    return { code: "FIELD_TRIGGER_OP_UNKNOWN", message: "Needs a change" };
  }
  const empty =
    data.value === undefined ||
    data.value === null ||
    data.value === "" ||
    (Array.isArray(data.value) && data.value.length === 0);
  if (NEEDS_VALUE.has(op) && empty) {
    return { code: "FIELD_TRIGGER_VALUE_MISSING", message: "Needs a value" };
  }
  return null;
};
