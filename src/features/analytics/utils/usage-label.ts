import type { DashboardUsage } from "../contracts";

const dashboards = (n: number) =>
  `${n} custom ${n === 1 ? "dashboard" : "dashboards"}`;

/**
 * "1 of 1 custom dashboard used"; after a downgrade, when more are saved than
 * the plan allows, say so plainly; the bare count on an unlimited plan.
 */
export function usageLabel({ used, limit }: DashboardUsage): string {
  if (limit < 0) return dashboards(used);
  if (used > limit) return `${dashboards(used)}, your plan includes ${limit}`;
  return `${used} of ${dashboards(limit)} used`;
}
