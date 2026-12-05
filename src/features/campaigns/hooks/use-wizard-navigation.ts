"use client";

import { useRouter } from "next/navigation";
import type { Dispatch, SetStateAction } from "react";
import { useCallback } from "react";
import type { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import {
  AUDIENCE_RATE_LIMIT_WAIT_MS,
  TOTAL_STEPS,
} from "@/campaigns/constants/campaign-form";
import {
  partitionAudienceSelection,
  resolveTagsToProfileIds,
} from "@/campaigns/lib/audience";
import {
  isRateLimitError,
  syncAudienceSettings,
} from "@/campaigns/lib/audience-sync";
import type { Segment } from "@/campaigns/types";
import { persistCampaignContent } from "@/campaigns/utils/persist-campaign-content";
import { buildTrackingPayload } from "@/campaigns/utils/tracking-payload";
import type { CampaignFormData } from "@/campaigns/validations";

export interface WizardNavigationParams {
  form: UseFormReturn<CampaignFormData>;
  campaignId: string | undefined;
  bootstrapError: string | null;
  safeSearchParams: URLSearchParams;
  currentStep: number;
  setCurrentStep: Dispatch<SetStateAction<number>>;
  segments: Segment[];
}

export interface WizardNavigation {
  handleNext: () => Promise<void>;
  handleBack: () => void;
}

/** The fields each step must validate before Continue. */
function fieldsForStep(
  step: number,
  channel: CampaignFormData["channel"]
): (keyof CampaignFormData)[] {
  if (step === 1) return ["selectedAudiences"];
  if (step !== 2) return [];
  // Step 2 validates the message fields rendered on the template step (push
  // has no sender identity, so only the subject/title applies).
  if (channel === "in-app-push") return ["emailSubject"];
  if (channel === "telegram") return ["telegramText"];
  if (channel === "sms") return ["smsBody"];
  if (channel === "whatsapp") return ["whatsappTemplateName"];
  return ["emailSubject", "senderName", "senderEmail"];
}

/**
 * Build the audience + tracking payload for the current form state. Expanding
 * tag selections into profile ids needs an await, so this is async.
 */
async function buildAudienceSyncOptions(
  data: CampaignFormData,
  segments: Segment[]
) {
  const { all, segmentIds, profileIds, tagNames } = partitionAudienceSelection(
    data.selectedAudiences,
    segments
  );
  const tagProfileIds = await resolveTagsToProfileIds(tagNames);
  const mergedProfileIds = Array.from(
    new Set([...profileIds, ...tagProfileIds])
  );
  return {
    audience: {
      segmentIds,
      profileIds: mergedProfileIds,
      ...(all ? { all: true } : {}),
    },
    tracking: buildTrackingPayload(data),
    skipEstimate: true,
  };
}

/**
 * Persist the audience/tracking selection before advancing. The audience
 * step's debounced autosync usually wrote it already (the change cache then
 * makes this a no-op); this flush covers a change made just before Continue. A
 * 429 (3 req/10s) is retried once after the window.
 */
async function flushAudience(
  campaignId: string,
  data: CampaignFormData,
  segments: Segment[]
): Promise<void> {
  const audiencePayload = await buildAudienceSyncOptions(data, segments);
  try {
    await syncAudienceSettings(campaignId, audiencePayload);
  } catch (e) {
    if (!isRateLimitError(e)) throw e;
    await new Promise((resolve) => {
      window.setTimeout(resolve, AUDIENCE_RATE_LIMIT_WAIT_MS);
    });
    await syncAudienceSettings(campaignId, audiencePayload);
  }
}

/** Continue / Back, with per-step validation, saves and URL sync. */
export function useWizardNavigation({
  form,
  campaignId,
  bootstrapError,
  safeSearchParams,
  currentStep,
  setCurrentStep,
  segments,
}: WizardNavigationParams): WizardNavigation {
  const router = useRouter();

  const syncUrlStep = useCallback(
    (nextStep: number) => {
      const next = new URLSearchParams(safeSearchParams.toString());
      next.set("step", String(nextStep));
      if (campaignId) next.set("campaign", campaignId);
      router.replace(`/campaigns/new?${next.toString()}`);
    },
    [campaignId, router, safeSearchParams]
  );

  const handleNext = useCallback(async () => {
    const fieldsToValidate = fieldsForStep(
      currentStep,
      form.getValues("channel")
    );

    const isValid = await form.trigger(fieldsToValidate);

    if (!isValid) {
      // Never fail silently. A blocked Continue with no feedback reads as a
      // dead button (the reported bug). Focus and announce the first offending
      // field - most often `senderName`, required when the sender-identity link
      // is missing and the name is blank, on a field below the fold.
      const { errors } = form.formState;
      const firstInvalid = fieldsToValidate.find((field) => errors[field]);
      if (firstInvalid) {
        form.setFocus(firstInvalid);
        const message = errors[firstInvalid]?.message;
        toast.error(
          typeof message === "string" && message.length > 0
            ? message
            : "Fix the highlighted field to continue."
        );
      }
      return;
    }
    if (!campaignId) {
      if (bootstrapError) {
        toast.error(bootstrapError);
        return;
      }
      toast.error("Campaign is still being created. Try again in a moment.");
      return;
    }

    try {
      if (currentStep === 1) {
        await flushAudience(campaignId, form.getValues(), segments);
      }

      if (currentStep === 2) {
        // Persist the message + template before moving to the preview so it
        // renders the current edits.
        await persistCampaignContent(campaignId, form.getValues());
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : "Failed to save step";
      toast.error(message);
      return;
    }

    if (currentStep < TOTAL_STEPS) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      syncUrlStep(nextStep);
    }
  }, [
    bootstrapError,
    campaignId,
    currentStep,
    form,
    segments,
    setCurrentStep,
    syncUrlStep,
  ]);

  const handleBack = useCallback(() => {
    if (currentStep > 1) {
      const nextStep = currentStep - 1;
      setCurrentStep(nextStep);
      syncUrlStep(nextStep);
    }
  }, [currentStep, setCurrentStep, syncUrlStep]);

  return { handleNext, handleBack };
}
