"use client";

import { useRouter } from "next/navigation";
import type { MutableRefObject } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import { campaignsService } from "@/features/campaigns/campaigns.service";
import type { CampaignFormData } from "@/features/campaigns/validations";

export interface LazyCampaignDraftParams {
  form: UseFormReturn<CampaignFormData>;
  /** The `?campaign=` id when editing an existing campaign. */
  initialCampaignFromUrl: string | undefined;
  safeSearchParams: URLSearchParams;
  /** The step on screen. Any step past the first needs a saved draft. */
  currentStep: number;
  currentStepRef: MutableRefObject<number>;
}

export interface LazyCampaignDraftState {
  campaignId: string | undefined;
  isBootstrappingCampaign: boolean;
  bootstrapError: string | null;
  /**
   * Create the draft now if it does not exist yet, and resolve to its id
   * (undefined when the create failed; the error is already surfaced). Calls
   * made while a create is in flight share it, so one draft is ever created.
   */
  ensureCampaign: () => Promise<string | undefined>;
  /** Clear the error and attempt the draft creation again. */
  retryBootstrap: () => void;
}

/** Name the draft is created with when the user has not typed one yet. */
export const UNTITLED_CAMPAIGN_NAME = "Untitled campaign";

/**
 * The campaign draft the wizard edits: the `?campaign=` id when editing, else
 * a draft created LAZILY, the first time the user shows intent: they change a
 * field, press Continue, or move past the first step.
 *
 * Opening the wizard must never write a campaign on its own. It used to create
 * an "Untitled campaign" on mount, so every visit that was not followed through
 * (a look around after signup, "Create campaign from segment", a stray link)
 * left an empty draft in the Campaigns list.
 */
export function useLazyCampaignDraft({
  form,
  initialCampaignFromUrl,
  safeSearchParams,
  currentStep,
  currentStepRef,
}: LazyCampaignDraftParams): LazyCampaignDraftState {
  const router = useRouter();
  const [campaignId, setCampaignId] = useState<string | undefined>(
    initialCampaignFromUrl
  );
  const [isBootstrappingCampaign, setIsBootstrappingCampaign] = useState(false);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const campaignIdRef = useRef<string | undefined>(campaignId);
  const bootstrapErrorRef = useRef<string | null>(null);
  const inFlightRef = useRef<Promise<string | undefined> | null>(null);
  // Latest URL params for the post-create URL write, without making
  // `ensureCampaign` change identity whenever the URL does.
  const searchParamsRef = useRef(safeSearchParams);
  useEffect(() => {
    searchParamsRef.current = safeSearchParams;
  }, [safeSearchParams]);

  useEffect(() => {
    campaignIdRef.current = campaignId;
  }, [campaignId]);

  const ensureCampaign = useCallback((): Promise<string | undefined> => {
    if (campaignIdRef.current) return Promise.resolve(campaignIdRef.current);
    if (inFlightRef.current) return inFlightRef.current;

    const create = async (): Promise<string | undefined> => {
      bootstrapErrorRef.current = null;
      setBootstrapError(null);
      setIsBootstrappingCampaign(true);
      try {
        const typedName = (form.getValues("campaignName") ?? "").trim();
        const created = await campaignsService.createCampaign({
          name: typedName || UNTITLED_CAMPAIGN_NAME,
          type: form.getValues("campaignType"),
          status: "draft",
        });
        if (!created?.id) throw new Error("Failed to create campaign draft");
        campaignIdRef.current = created.id;
        setCampaignId(created.id);

        const next = new URLSearchParams(searchParamsRef.current.toString());
        next.set("campaign", created.id);
        next.set("step", String(currentStepRef.current));
        router.replace(`/campaigns/new?${next.toString()}`);
        return created.id;
      } catch (e) {
        const message =
          e instanceof Error ? e.message : "Failed to create campaign";
        bootstrapErrorRef.current = message;
        setBootstrapError(message);
        toast.error(message);
        return undefined;
      } finally {
        setIsBootstrappingCampaign(false);
        inFlightRef.current = null;
      }
    };

    const pending = create();
    inFlightRef.current = pending;
    return pending;
  }, [currentStepRef, form, router]);

  // Intent signal 1: the user changed a field. Programmatic defaults (sender,
  // timezone, a `?segment=` preselect, URL prefills) are set without
  // `shouldDirty`, so they never count. `subscribe` reads the dirty flag
  // without re-rendering the page on every keystroke. A failed create is not
  // retried from here; Continue or Retry does that.
  useEffect(() => {
    if (initialCampaignFromUrl) return;
    return form.subscribe({
      formState: { isDirty: true },
      callback: ({ isDirty }) => {
        if (!isDirty) return;
        if (campaignIdRef.current || bootstrapErrorRef.current) return;
        ensureCampaign().catch(() => undefined);
      },
    });
  }, [ensureCampaign, form, initialCampaignFromUrl]);

  // Intent signal 2: the user is past the first step (a rail jump or a link
  // straight to the message step). Those steps edit a saved draft.
  useEffect(() => {
    if (currentStep <= 1) return;
    if (campaignIdRef.current || bootstrapErrorRef.current) return;
    ensureCampaign().catch(() => undefined);
  }, [currentStep, ensureCampaign]);

  const retryBootstrap = useCallback(() => {
    ensureCampaign().catch(() => undefined);
  }, [ensureCampaign]);

  return {
    campaignId,
    isBootstrappingCampaign,
    bootstrapError,
    ensureCampaign,
    retryBootstrap,
  };
}
