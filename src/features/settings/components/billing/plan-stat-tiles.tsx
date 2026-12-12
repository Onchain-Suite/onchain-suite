import { NoValue } from "@/components/common/no-value";

import { StatTile, StatusPill } from "../settings-card";
import type { PlanUsageView } from "@/settings/hooks/use-plan-usage";

export interface PlanStatTilesProps {
  plan: PlanUsageView;
}

/** Plan, price, billing cycle and status of the workspace. */
export function PlanStatTiles({ plan }: PlanStatTilesProps) {
  const { status } = plan;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatTile label="Plan">{plan.planName ?? <NoValue />}</StatTile>
      <StatTile label="Price">{plan.priceLabel ?? <NoValue />}</StatTile>
      <StatTile label="Billing">
        {plan.billingCycleLabel ?? <NoValue />}
      </StatTile>
      <StatTile label="Status">
        {status.label ? (
          <span className="flex flex-col gap-1">
            <StatusPill tone={status.tone}>{status.label}</StatusPill>
            {status.note ? (
              <span className="text-xs text-muted-foreground">
                {status.note}
              </span>
            ) : null}
          </span>
        ) : (
          <NoValue />
        )}
      </StatTile>
    </div>
  );
}
