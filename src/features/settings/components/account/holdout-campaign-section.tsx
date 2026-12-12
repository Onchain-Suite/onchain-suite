import { Label } from "@/components/ui/label";

import { HoldoutPctField } from "./holdout-pct-field";
import { SUGGESTED_CAMPAIGN_PCT } from "@/settings/holdout.service";
import type { HoldoutController } from "@/settings/hooks/use-holdout-policy";
import { showsPctError } from "@/settings/utils/holdout-draft";

interface HoldoutCampaignSectionProps {
  holdout: HoldoutController;
}

export function HoldoutCampaignSection({
  holdout,
}: HoldoutCampaignSectionProps) {
  const { policy, draft, canEdit, busy } = holdout;
  return (
    <section className="space-y-2">
      <Label htmlFor="holdout-campaign-pct">Per-campaign control group</Label>
      <HoldoutPctField
        id="holdout-campaign-pct"
        value={draft.campaignPct}
        onChange={holdout.setCampaignPct}
        disabled={!canEdit || busy}
        suggested={SUGGESTED_CAMPAIGN_PCT}
        offerSuggestion={canEdit && Number(draft.campaignPct) === 0}
        busy={busy}
        aria-describedby="holdout-campaign-help"
      />
      <p id="holdout-campaign-help" className="text-xs text-muted-foreground">
        Withheld at random from each campaign to measure its lift. 0 turns the
        holdout off. A campaign needs about{" "}
        {policy?.singleCampaignFloor.toLocaleString()} eligible contacts to
        resolve a lift reliably.
      </p>
      {showsPctError(draft.campaignPct) ? (
        <p className="text-xs text-destructive">
          Enter a number between 0 and 100.
        </p>
      ) : null}
    </section>
  );
}
