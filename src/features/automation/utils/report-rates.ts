/**
 * Open rate and CTR for the automations report, on the same definition the
 * campaigns use (backend `campaign/analytics/engagement-rates.ts`).
 *
 * The denominator is never smaller than the people counted in the numerator:
 * an open or a click proves delivery, and delivery receipts lag the pixel. With
 * plain opened / delivered an automation read 112.5% while its receipts caught
 * up.
 */

export interface EngagementCounts {
  delivered: number;
  opened: number;
  clicked: number;
}

export interface EngagementRates {
  openRate: number | null;
  clickRate: number | null;
}

/** Messages known to have arrived: delivered, or opened / clicked if more. */
export const engagementDenominator = ({
  delivered,
  opened,
  clicked,
}: EngagementCounts): number => Math.max(delivered, opened, clicked, 0);

/** Percent, or null when the denominator is 0 - never a fabricated 0%. */
export const ratePercent = (
  numerator: number,
  denominator: number
): number | null => (denominator > 0 ? (numerator / denominator) * 100 : null);

/** One automation's open rate and CTR. */
export const engagementRates = (counts: EngagementCounts): EngagementRates => {
  const denominator = engagementDenominator(counts);
  return {
    openRate: ratePercent(counts.opened, denominator),
    clickRate: ratePercent(counts.clicked, denominator),
  };
};

/**
 * The report-wide rate: Σopened / Σ(each automation's own denominator).
 *
 * Pooled rather than averaged or summed. Adding each automation's percentage
 * gave figures over 100% that were not a rate of anything, and taking the max
 * of the summed counts would let one automation's lagging receipts be covered
 * by another's surplus.
 */
export const pooledEngagementRates = (
  rows: readonly EngagementCounts[]
): EngagementRates => {
  let opened = 0;
  let clicked = 0;
  let denominator = 0;
  for (const row of rows) {
    opened += row.opened;
    clicked += row.clicked;
    denominator += engagementDenominator(row);
  }
  return {
    openRate: ratePercent(opened, denominator),
    clickRate: ratePercent(clicked, denominator),
  };
};
