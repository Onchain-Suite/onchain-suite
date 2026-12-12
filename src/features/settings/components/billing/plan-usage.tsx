"use client";

import { PaygWalletCard } from "./payg-wallet-card";
import { PlanOverageNotice } from "./plan-overage-notice";
import { PlanStatTiles } from "./plan-stat-tiles";
import { PlanUsageActions } from "./plan-usage-actions";
import { UsageCostBreakdown } from "./usage-cost-breakdown";
import { UsageRows } from "./usage-rows";
import { SettingsCard } from "@/settings/components/settings-card";
import { usePlanUsage } from "@/settings/hooks/use-plan-usage";

/**
 * Settings > Billing "Plan & usage": the workspace's plan, price, cycle and
 * status, its usage meters, what usage costs, and the prepaid wallet.
 */
const PlanUsage = () => {
  const { plan, usage } = usePlanUsage();

  return (
    <SettingsCard
      title="Plan & usage"
      description="Current plan, what's left this cycle, and what happens beyond it"
      action={<PlanUsageActions planName={plan.planName ?? undefined} />}
    >
      <PlanStatTiles plan={plan} />
      <UsageRows state={usage.state} rows={usage.rows} />
      <PlanOverageNotice />
      <div className="mt-6">
        <UsageCostBreakdown />
      </div>
      <div className="mt-6">
        <PaygWalletCard planKey={plan.planKey} />
      </div>
    </SettingsCard>
  );
};

export default PlanUsage;
