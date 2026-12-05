"use client";

import { useRouter } from "next/navigation";
import type { MutableRefObject } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import { campaignsService } from "@/campaigns/campaigns.service";
import type { CampaignFormData } from "@/campaigns/validations";

export interface CampaignBootstrapParams {
  form: UseFormReturn<CampaignFormData>;
  initialCampaignFromUrl: string | undefined;
  safeSearchParams: URLSearchParams;
  currentStepRef: MutableRefObject<number>;
}

export interface CampaignBootstrapState {
  campaignId: string | undefined;
  isBootstrappingCampaign: boolean;
  bootstrapError: string | null;
  /** Clear the error so the draft creation is attempted again. */
  retryBootstrap: () => void;
}

/**
 * The campaign draft the wizard edits: the `?campaign=` id when editing, else a
 * fresh "Untitled campaign" draft created on mount (and written to the URL).
 */
export function useCampaignBootstrap({
  form,
  initialCampaignFromUrl,
  safeSearchParams,
  currentStepRef,
}: CampaignBootstrapParams): CampaignBootstrapState {
  const router = useRouter();
  const [campaignId, setCampaignId] = useState<string | undefined>(
    initialCampaignFromUrl
  );
  const [isBootstrappingCampaign, setIsBootstrappingCampaign] = useState(false);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const campaignIdRef = useRef<string | undefined>(campaignId);
  const isBootstrappingInFlightRef = useRef<boolean>(false);

  useEffect(() => {
    campaignIdRef.current = campaignId;
  }, [campaignId]);

  useEffect(() => {
    const ensureCampaign = async () => {
      if (campaignIdRef.current) return;
      if (isBootstrappingInFlightRef.current) return;
      if (bootstrapError) return;

      isBootstrappingInFlightRef.current = true;
      setIsBootstrappingCampaign(true);
      setBootstrapError(null);
      try {
        const created = await campaignsService.createCampaign({
          name: "Untitled campaign",
          type: form.getValues("campaignType"),
          status: "draft",
        });
        if (!created?.id) throw new Error("Failed to create campaign draft");
        setCampaignId(created.id);

        const next = new URLSearchParams(safeSearchParams.toString());
        next.set("campaign", created.id);
        next.set("step", String(currentStepRef.current));
        router.replace(`/campaigns/new?${next.toString()}`);
      } catch (e) {
        const message =
          e instanceof Error ? e.message : "Failed to create campaign";
        setBootstrapError(message);
        toast.error(message);
      } finally {
        setIsBootstrappingCampaign(false);
        isBootstrappingInFlightRef.current = false;
      }
    };

    ensureCampaign().catch(() => undefined);
  }, [bootstrapError, currentStepRef, form, router, safeSearchParams]);

  const retryBootstrap = useCallback(() => {
    setBootstrapError(null);
    isBootstrappingInFlightRef.current = false;
  }, []);

  return {
    campaignId,
    isBootstrappingCampaign,
    bootstrapError,
    retryBootstrap,
  };
}
