export const asText = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

/** Placeholder labels older graphs stored in place of a real selection. */
const PLACEHOLDERS = new Set([
  "select contract",
  "select event",
  "select a contract",
  "select an event",
]);

export const field = (data: Record<string, unknown>, key: string): string => {
  const value = asText(data[key]);
  return PLACEHOLDERS.has(value.toLowerCase()) ? "" : value;
};

/**
 * A DeFi Health Factor threshold → a positive number, or 0 when unusable.
 *
 * The health factor is a ratio (1.0 is the liquidation line, `INVALID_DEFI_THRESHOLD`),
 * so the trigger fires when a position drops below the level the user sets. Any
 * value at or below 0 is not a real threshold - it would either never fire or
 * match everything - so it is treated as unset, exactly as the backend does.
 */
export const parseHealthFactorThreshold = (input: unknown): number => {
  if (typeof input === "number") {
    return Number.isFinite(input) && input > 0 ? input : 0;
  }
  const text = asText(input);
  if (text.length === 0) return 0;
  const value = Number(text);
  return Number.isFinite(value) && value > 0 ? value : 0;
};
