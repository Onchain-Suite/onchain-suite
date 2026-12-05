"use client";

import type { MutableRefObject } from "react";
import { useEffect, useRef } from "react";
import type { UseFormReturn } from "react-hook-form";

import { campaignsService } from "@/campaigns/campaigns.service";
import { AUTOSAVE_INTERVAL_MS } from "@/campaigns/constants/campaign-form";
import { computeScheduleUtcIso } from "@/campaigns/utils/schedule";
import type { CampaignFormData } from "@/campaigns/validations";

export interface CampaignAutosaveParams {
  form: UseFormReturn<CampaignFormData>;
  campaignId: string | undefined;
  isHydrating: boolean;
  isBootstrapping: boolean;
  currentStepRef: MutableRefObject<number>;
  activeTimezone: string;
}

/**
 * Save the whole draft every 15s while it changes. Skips while a hydration or
 * bootstrap is in flight, and when the payload is identical to the last save.
 */
export function useCampaignAutosave({
  form,
  campaignId,
  isHydrating,
  isBootstrapping,
  currentStepRef,
  activeTimezone,
}: CampaignAutosaveParams): void {
  const campaignIdRef = useRef<string | undefined>(campaignId);
  const isHydratingRef = useRef<boolean>(isHydrating);
  const isBootstrappingRef = useRef<boolean>(isBootstrapping);
  const lastAutosavePayloadRef = useRef<string>("");

  useEffect(() => {
    campaignIdRef.current = campaignId;
  }, [campaignId]);

  useEffect(() => {
    isHydratingRef.current = isHydrating;
  }, [isHydrating]);

  useEffect(() => {
    isBootstrappingRef.current = isBootstrapping;
  }, [isBootstrapping]);

  useEffect(() => {
    if (!campaignId) return;

    const interval = setInterval(() => {
      const id = campaignIdRef.current;
      if (!id) return;
      if (isHydratingRef.current) return;
      if (isBootstrappingRef.current) return;

      const values = form.getValues();
      const scheduleDateIso = computeScheduleUtcIso(values, activeTimezone);

      const payload = {
        step: currentStepRef.current,
        ...values,
        scheduleDate: scheduleDateIso,
      };

      const serialized = JSON.stringify(payload);
      if (serialized === lastAutosavePayloadRef.current) return;
      lastAutosavePayloadRef.current = serialized;

      campaignsService.autosaveCampaign(id, payload).catch(() => undefined);
    }, AUTOSAVE_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [campaignId, activeTimezone, currentStepRef, form]);
}
