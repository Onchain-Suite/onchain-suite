/** Decimals assumed for a node that never set any (most ERC-20s). */
export const DEFAULT_AMOUNT_DECIMALS = 18;
const MAX_AMOUNT_DECIMALS = 36;

/**
 * The token decimals stored on a node. Unset reads as the default; a stored
 * value that is not an integer 0 to 36 is invalid (null), never silently 0,
 * because wrong decimals move the threshold by orders of magnitude.
 */
export const readAmountDecimals = (raw: unknown): number | null => {
  if (raw === undefined || raw === null || raw === "") {
    return DEFAULT_AMOUNT_DECIMALS;
  }
  const n =
    typeof raw === "number"
      ? raw
      : typeof raw === "string" && raw.trim() !== ""
        ? Number(raw)
        : Number.NaN;
  return Number.isInteger(n) && n >= 0 && n <= MAX_AMOUNT_DECIMALS ? n : null;
};
