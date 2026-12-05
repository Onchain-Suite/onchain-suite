"use client";

import { PickField } from "./pick-field";
import type { StepPanelModel } from "@/automation/types/builder";
import { ensureOption } from "@/automation/utils/builder-options";
import { asString } from "@/automation/utils/coerce";

export interface DispatchSectionProps {
  model: StepPanelModel;
}

/** The send-campaign step: which campaign to dispatch. */
export function DispatchSection({ model }: DispatchSectionProps) {
  const { pickers } = model;
  const { data } = model.step.selection;
  return (
    <PickField
      label="Campaign"
      value={asString(data.campaignId)}
      options={ensureOption(pickers.campaignOptions, asString(data.campaignId))}
      onChange={(next) => {
        const picked = pickers.campaignOptions.find((o) => o.value === next);
        model.step.updateSelectedNodeData({
          campaignId: next,
          campaignName: picked?.label ?? next,
        });
      }}
      placeholder={
        pickers.campaignsLoading ? "Loading campaigns…" : "Choose a campaign"
      }
      hint="Sends this campaign to the contact when they reach this step."
    />
  );
}
