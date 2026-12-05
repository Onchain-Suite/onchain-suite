"use client";

import { BeakerIcon as BeakerGlyph } from "@hugeicons/core-free-icons";
import { useQuery } from "@tanstack/react-query";

import { hugeicon } from "@/components/common";

import {
  expectedHoldoutFraction,
  heldFromEligible,
  holdoutActive,
  isMeasurable,
} from "@/features/campaigns/utils/holdout";
import { holdoutService } from "@/features/settings/holdout.service";

const BeakerIcon = hugeicon(BeakerGlyph, "BeakerIcon");

interface HoldoutNoteProps {
  /** The eligible audience estimate for this campaign (null while unknown). */
  eligible: number | null;
}

/**
 * Tells the sender that a random control group is being withheld from this
 * campaign (so its lift can be measured) and whether the audience is large
 * enough to resolve one. Renders nothing when the org has no holdout configured,
 * so a workspace that never opts in never sees it.
 */
export function HoldoutNote({ eligible }: HoldoutNoteProps) {
  const policyQuery = useQuery({
    queryKey: ["organization", "settings", "holdout"],
    queryFn: () => holdoutService.getSettings(),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });

  const policy = policyQuery.data;
  if (!policy || !holdoutActive(policy)) return null;

  const pct = Math.round(expectedHoldoutFraction(policy) * 100);
  const held =
    typeof eligible === "number" ? heldFromEligible(eligible, policy) : null;
  const measurable =
    typeof eligible === "number" &&
    isMeasurable(eligible, policy.singleCampaignFloor);

  return (
    <div className="flex gap-3 rounded-xl border border-info/30 bg-info/10 p-3 text-sm text-info">
      <BeakerIcon aria-hidden="true" className="h-5 w-5 shrink-0" />
      <div className="space-y-1">
        <p>
          {held !== null ? (
            <>
              About{" "}
              <span className="font-semibold">{held.toLocaleString()}</span>{" "}
              wallets ({pct}% of this audience) are held back as a control and
              won&apos;t be messaged, so you can measure this campaign&apos;s
              lift.
            </>
          ) : (
            <>
              {pct}% of this audience is held back at random as a control and
              won&apos;t be messaged, so you can measure this campaign&apos;s
              lift.
            </>
          )}
        </p>
        {typeof eligible === "number" ? (
          <p className="text-xs opacity-80">
            {measurable
              ? "Your audience is large enough to resolve a clear lift."
              : `Below about ${policy.singleCampaignFloor.toLocaleString()} eligible, so the lift may come back inconclusive.`}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export default HoldoutNote;
