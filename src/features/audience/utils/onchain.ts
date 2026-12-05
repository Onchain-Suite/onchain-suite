/**
 * Read a profile/member's on-chain PORTFOLIO value in USD from `onchain`
 * (`portfolioValueUsd`, or the `lifetimeValueUsd` alias some responses use for
 * the same figure). This is what the wallet holds at its last enrichment, NOT
 * estimated lifetime value (est. LTV, the profile's figure). Returns null when
 * the API didn't return a value - callers render "-" rather than inventing one.
 */
export function portfolioUsd(input: unknown): number | null {
  if (!input || typeof input !== "object") return null;
  const { onchain } = input as { onchain?: unknown };
  if (!onchain || typeof onchain !== "object") return null;
  const o = onchain as Record<string, unknown>;
  const value = o.portfolioValueUsd ?? o.lifetimeValueUsd;
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * How current a contact's on-chain figures are, as the API sends it beside
 * them (`onchain.asOf` / `onchain.partial`, or a profile's
 * `onchainSummary.freshness`). `partial` is true when a chain was left out
 * because its data is older than the window; null means the API did not say
 * (an older row), which is unknown, not complete.
 */
export interface OnchainFreshness {
  asOf: string | null;
  partial: boolean | null;
}

export function readOnchainFreshness(input: unknown): OnchainFreshness {
  const none: OnchainFreshness = { asOf: null, partial: null };
  if (!input || typeof input !== "object") return none;
  const rec = input as Record<string, unknown>;
  const summary =
    rec.onchainSummary && typeof rec.onchainSummary === "object"
      ? ((rec.onchainSummary as Record<string, unknown>).freshness as unknown)
      : null;
  const source = (
    summary && typeof summary === "object" ? summary : rec.onchain
  ) as Record<string, unknown> | null | undefined;
  if (!source || typeof source !== "object") return none;
  const asOf =
    typeof source.asOf === "string" && Number.isFinite(Date.parse(source.asOf))
      ? source.asOf
      : null;
  const partial = typeof source.partial === "boolean" ? source.partial : null;
  return { asOf, partial };
}
