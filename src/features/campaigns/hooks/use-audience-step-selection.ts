"use client";

import type { UseFormReturn } from "react-hook-form";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { ALL_CONTACTS_SELECTION_ID } from "@/campaigns/utils/audience";
import type {
  CampaignChannel,
  CampaignFormData,
} from "@/campaigns/validations";

export interface UseAudienceStepSelectionParams {
  form: UseFormReturn<CampaignFormData>;
  selectedAudiences: string[];
  allSelected: boolean;
}

/** Stable form-writing handlers for the audience step's leaves. */
export function useAudienceStepSelection({
  form,
  selectedAudiences,
  allSelected,
}: UseAudienceStepSelectionParams) {
  // Picking a channel also keeps campaignType in step: email is the email-blast
  // type, every other channel is a smart-sending campaign. Downstream wizard
  // steps read `channel`, so the message editor and launch switch follow.
  const setChannel = useStableCallback((next: CampaignChannel) => {
    form.setValue("channel", next, { shouldDirty: true });
    form.setValue(
      "campaignType",
      next === "email" ? "email-blast" : "smart-sending",
      { shouldDirty: true }
    );
  });

  const toggleSelection = useStableCallback((id: string) => {
    // Picking a specific audience clears the mutually-exclusive "Everyone".
    const base = selectedAudiences.filter(
      (x) => x !== ALL_CONTACTS_SELECTION_ID
    );
    const next = base.includes(id)
      ? base.filter((x) => x !== id)
      : [...base, id];
    form.setValue("selectedAudiences", next, { shouldDirty: true });
  });

  // "Everyone" is exclusive: selecting it replaces any specific picks.
  const toggleEveryone = useStableCallback(() => {
    form.setValue(
      "selectedAudiences",
      allSelected ? [] : [ALL_CONTACTS_SELECTION_ID],
      { shouldDirty: true }
    );
  });

  const clearSelection = useStableCallback(() =>
    form.setValue("selectedAudiences", [], { shouldDirty: true })
  );

  const setSendToUnengaged = useStableCallback((value: boolean) =>
    form.setValue("sendToUnengaged", value, { shouldDirty: true })
  );

  return {
    setChannel,
    toggleSelection,
    toggleEveryone,
    clearSelection,
    setSendToUnengaged,
  };
}
