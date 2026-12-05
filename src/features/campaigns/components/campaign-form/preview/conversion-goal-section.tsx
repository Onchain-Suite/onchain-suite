"use client";

import { GoalPicker } from "@/campaigns/components/campaign-form/goal-picker";
import { useCampaignGoal } from "@/campaigns/hooks/use-campaign-goal";

interface ConversionGoalSectionProps {
  campaignId: string;
}

/** Conversion goal: what counts as success after the open, measured on-chain
 *  within the goal's window. Saved to the campaign's goals endpoint,
 *  independent of the form draft. */
export function ConversionGoalSection({
  campaignId,
}: ConversionGoalSectionProps) {
  const { goalId, setGoal } = useCampaignGoal(campaignId);
  return (
    <div>
      <div className="text-sm font-medium text-foreground">Conversion goal</div>
      <div className="mt-3">
        <GoalPicker value={goalId} onChange={setGoal} />
      </div>
    </div>
  );
}
