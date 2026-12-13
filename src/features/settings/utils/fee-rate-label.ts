import { bpsToPercent } from "@/settings/utils/project-value";

/**
 * The chip on a saved contract: "Set fee rate" when none is configured, else
 * "Fee rate 0.3%". A real 0 stays "Fee rate 0%" ("earns nothing" is a setting,
 * unlike an unset rate).
 */
export const feeRateChipLabel = (feeBps: number | undefined): string =>
  feeBps === undefined ? "Set fee rate" : `Fee rate ${bpsToPercent(feeBps)}%`;
