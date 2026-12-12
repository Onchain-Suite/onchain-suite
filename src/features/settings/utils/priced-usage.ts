import type { PricedUsageResponse } from "@/billing/contracts";

/**
 * The priced-usage response, only when it carries the shape the breakdown
 * renders. A partial or empty payload (or an error) is undefined, so the view
 * falls back instead of throwing on `plan.label` / `lines.map`.
 */
export function usablePricedUsage(
  data: PricedUsageResponse | null | undefined
): PricedUsageResponse | undefined {
  return data?.plan && Array.isArray(data.lines) ? data : undefined;
}

/** The per-unit rate of a line: the unit in the singular, "emails" to "email". */
export function pricedRateUnit(unit: string): string {
  return unit.replace(/s$/, "");
}
