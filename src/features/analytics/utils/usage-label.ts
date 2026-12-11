import type { DashboardUsage } from "../contracts";

/** "1 of 1 custom dashboards used", or just the count on an unlimited plan. */
export function usageLabel({ used, limit }: DashboardUsage): string {
  if (limit < 0)
    return `${used} custom ${used === 1 ? "dashboard" : "dashboards"}`;
  return `${used} of ${limit} custom ${limit === 1 ? "dashboard" : "dashboards"} used`;
}
