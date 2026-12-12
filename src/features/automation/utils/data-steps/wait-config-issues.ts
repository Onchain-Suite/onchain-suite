/** Config keys the backend can name in a wait issue's path. */
const DURATION_KEYS = new Set([
  "seconds",
  "minutes",
  "hours",
  "days",
  "milliseconds",
  "delayMs",
  "durationMs",
  "amount",
  "value",
  "unit",
  "until",
  "timezone",
  "duration",
  "delaySeconds",
]);

/**
 * The panel field a wait issue belongs on: from the config key in its path
 * (`data.waitFor`), else from its code (`WAIT_EVENT_MISSING`). "duration" is
 * the How long / Wait up to row, whatever unit key the backend named.
 */
export const waitIssueField = (key: string, code: string): string | null => {
  if (key) {
    if (DURATION_KEYS.has(key)) return "duration";
    if (key === "waitFor" || key === "eventType") return "waitFor";
    if (key === "filter") return "filter";
    if (key === "mode") return "mode";
    return null;
  }
  if (code === "WAIT_EVENT_MISSING") return "waitFor";
  if (code.startsWith("WAIT_FILTER")) return "filter";
  if (code === "WAIT_MODE_UNKNOWN") return "mode";
  if (code.startsWith("WAIT_DURATION") || code === "INVALID_WAIT_CONFIG") {
    return "duration";
  }
  return null;
};
