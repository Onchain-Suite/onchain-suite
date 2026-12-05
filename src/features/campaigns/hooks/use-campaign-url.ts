"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";
import type { UseFormReturn } from "react-hook-form";

import { TOTAL_STEPS } from "@/campaigns/constants/campaign-form";
import type { CampaignFormData } from "@/campaigns/validations";

export interface CampaignUrlState {
  safeSearchParams: URLSearchParams;
  initialStep: number;
  initialCampaignFromUrl: string | undefined;
}

/** The wizard's URL inputs: `?step=` (clamped) and `?campaign=` (trimmed). */
export function useCampaignUrl(): CampaignUrlState {
  const searchParams = useSearchParams();
  const safeSearchParams = useMemo(
    () => searchParams ?? new URLSearchParams(),
    [searchParams]
  );

  const initialStep = useMemo(() => {
    const raw = Number(safeSearchParams.get("step") ?? "1");
    if (!Number.isFinite(raw)) return 1;
    return Math.min(TOTAL_STEPS, Math.max(1, Math.trunc(raw)));
  }, [safeSearchParams]);

  const initialCampaignFromUrl = useMemo(() => {
    const raw = safeSearchParams.get("campaign");
    return raw && raw.trim().length > 0 ? raw.trim() : undefined;
  }, [safeSearchParams]);

  return { safeSearchParams, initialStep, initialCampaignFromUrl };
}

/**
 * Seed the form from the URL. `?segment=<id>` (from "Create campaign from
 * segment") seeds the audience on a fresh campaign, once on mount and ignored
 * when editing one. The editor's return trip carries subject / sender / name /
 * channel back as params.
 */
export function useUrlPrefill(
  form: UseFormReturn<CampaignFormData>,
  safeSearchParams: URLSearchParams
): void {
  useEffect(() => {
    const segmentId = safeSearchParams.get("segment");
    const campaignId = safeSearchParams.get("campaign");
    if (segmentId && !campaignId) {
      form.setValue("selectedAudiences", [segmentId], { shouldDirty: false });
    }
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const subject = safeSearchParams.get("subject");
    const senderName = safeSearchParams.get("senderName");
    const senderEmail = safeSearchParams.get("senderEmail");
    const name = safeSearchParams.get("name");
    const channel = safeSearchParams.get("channel");

    if (subject) form.setValue("emailSubject", subject);
    if (senderName) form.setValue("senderName", senderName);
    if (senderEmail) form.setValue("senderEmail", senderEmail);
    if (name) form.setValue("campaignName", name);
    if (
      channel === "email" ||
      channel === "in-app-push" ||
      channel === "telegram"
    ) {
      form.setValue("channel", channel);
    }
  }, [form, safeSearchParams]);
}
