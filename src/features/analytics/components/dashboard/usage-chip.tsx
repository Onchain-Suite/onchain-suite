"use client";

import { Badge } from "@/components/reui/badge";

import { useAnalyticsView } from "@/analytics/hooks/use-analytics-view";
import { usageLabel } from "@/analytics/utils/usage-label";

/** How many custom dashboards the plan allows, and how many are used. */
export function UsageChip() {
  const { usage, atLimit } = useAnalyticsView();
  return (
    <Badge
      variant={atLimit ? "warning-light" : "primary-light"}
      size="lg"
      radius="full"
    >
      {usageLabel(usage)}
    </Badge>
  );
}
