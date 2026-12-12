"use client";

import { Skeleton } from "@/components/ui/skeleton";

import { HoldoutCampaignSection } from "./holdout-campaign-section";
import { HoldoutGlobalSection } from "./holdout-global-section";
import { HoldoutSaveBar } from "./holdout-save-bar";
import { SettingsCard } from "@/settings/components/settings-card";
import { useHoldoutPolicy } from "@/settings/hooks/use-holdout-policy";
import { holdoutBadgeLabel } from "@/settings/utils/holdout-draft";

/**
 * Org-wide holdout policy - the control groups used to measure campaign lift.
 *
 * `campaignPct` withholds a random slice of each campaign to measure that
 * campaign; the global holdout withholds a rotating slice of every send to
 * measure the whole programme. Held contacts are never messaged and never
 * billed. Owner/admin only to change.
 */
export function HoldoutCard() {
  const holdout = useHoldoutPolicy();
  const { policy } = holdout;

  return (
    <SettingsCard
      title="Holdout & lift"
      description="Hold back a random control group to measure how much each campaign actually lifts conversions. Held contacts are never messaged or billed."
      action={
        policy ? (
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
            {holdoutBadgeLabel(policy)}
          </span>
        ) : undefined
      }
    >
      {holdout.isPending ? (
        <div className="space-y-4">
          <Skeleton className="h-10 w-full max-w-xs rounded-lg" />
          <Skeleton className="h-6 w-64 rounded-lg" />
        </div>
      ) : holdout.isError || !policy ? (
        <p className="text-sm text-warning">
          Couldn&apos;t load the holdout policy.{" "}
          <button
            type="button"
            onClick={holdout.refetch}
            className="font-medium text-link hover:underline"
          >
            Retry
          </button>
        </p>
      ) : (
        <div className="space-y-5">
          <HoldoutCampaignSection holdout={holdout} />
          <HoldoutGlobalSection holdout={holdout} />
          <HoldoutSaveBar holdout={holdout} />
        </div>
      )}
    </SettingsCard>
  );
}

export default HoldoutCard;
