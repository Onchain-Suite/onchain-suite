"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { UseFormReturn } from "react-hook-form";

import {
  isRateLimitError,
  resolveTagsToProfileIds,
  seedAudienceSyncCache,
  syncAudienceSettings,
} from "@/campaigns/audience-sync.service";
import type { CampaignAudienceEstimate } from "@/campaigns/campaigns.service";
import {
  SYNC_DEBOUNCE_MS,
  SYNC_RATE_LIMIT_RETRY_MS,
} from "@/campaigns/constants/audience-step";
import type { AudienceStepFormValues } from "@/campaigns/hooks/use-audience-step-form-values";
import type { List, Segment } from "@/campaigns/types";
import {
  buildUtmParams,
  getEstimatedRecipientsValue,
  parseWindowOverride,
} from "@/campaigns/utils/audience-step-estimate";
import {
  buildAudiencePayload,
  splitAudienceSelection,
} from "@/campaigns/utils/audience-step-sync";
import { buildTrackingPayload } from "@/campaigns/utils/tracking-payload";
import type { CampaignFormData } from "@/campaigns/validations";

export interface UseAudienceStepSyncParams {
  form: UseFormReturn<CampaignFormData>;
  campaignId?: string | null;
  canSync: boolean;
  values: AudienceStepFormValues;
  segments: Segment[];
  lists: List[];
  profileOptions: List[];
}

/**
 * Live audience autosync plus the estimate it returns. The backend rate-limits
 * these endpoints (3 requests/10s), so this only sends payloads that actually
 * changed: the first run seeds the change cache from hydrated state and just
 * fetches the estimate; later runs write only what changed. A 429 is retried
 * once after the limit window instead of surfacing an error.
 */
export function useAudienceStepSync({
  form,
  campaignId,
  canSync,
  values,
  segments,
  lists,
  profileOptions,
}: UseAudienceStepSyncParams) {
  const {
    selectedAudiences,
    smartSending,
    windowOverrideDraft,
    trackingParameters,
    sendToUnengaged,
  } = values;
  const [estimatedRecipients, setEstimatedRecipients] = useState<number | null>(
    null
  );
  // Full "Don't send to" breakdown from the last estimate (real backend counts).
  const [estimateBreakdown, setEstimateBreakdown] =
    useState<CampaignAudienceEstimate | null>(null);
  /**
   * Withhold this campaign from contacts tagged `internal`/`team`.
   *
   * Defaults to FALSE, and that default is deliberate: this was a toggle for
   * the whole life of the feature while the send path ignored it, so those
   * contacts have been receiving campaign mail. Defaulting to exclusion would
   * silently withhold mail from every already-saved campaign. Seeded once from
   * the server's stored value, then owned here.
   */
  const [excludeInternal, setExcludeInternal] = useState(false);
  const hasSeededInternalRef = useRef(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const syncSequenceRef = useRef(0);
  const hasSeededSyncRef = useRef(false);

  const utmParams = useMemo(
    () =>
      buildUtmParams(trackingParameters, {
        utmSource: values.utmSource,
        utmMedium: values.utmMedium,
        utmCampaign: values.utmCampaign,
        utmTerm: values.utmTerm,
        utmContent: values.utmContent,
      }),
    [
      trackingParameters,
      values.utmSource,
      values.utmMedium,
      values.utmCampaign,
      values.utmTerm,
      values.utmContent,
    ]
  );
  const windowOverride = useMemo(
    () => parseWindowOverride(windowOverrideDraft),
    [windowOverrideDraft]
  );

  // Stable, content-based signatures for the autosync effect. Depending on the
  // raw arrays would re-fire the effect on every render (the `lists` prop
  // defaults to a fresh array each time), leaving the recipient spinner
  // rolling forever. Keys change only when the underlying data actually does.
  const selectionKey = useMemo(
    () => selectedAudiences.join("|"),
    [selectedAudiences]
  );
  const segmentsKey = useMemo(
    () => segments.map((s) => `${s.id}:${s.count}`).join("|"),
    [segments]
  );
  const profileOptionsKey = useMemo(
    () => profileOptions.map((p) => p.id).join("|"),
    [profileOptions]
  );
  const utmKey = useMemo(() => JSON.stringify(utmParams ?? null), [utmParams]);

  // Latest values read inside the effect without widening its deps.
  const syncInputsRef = useRef({
    selectedAudiences,
    segments,
    lists,
    excludeInternal,
  });
  syncInputsRef.current = {
    selectedAudiences,
    segments,
    lists,
    excludeInternal,
  };

  useEffect(() => {
    if (!campaignId || !canSync) return;

    const currentSequence = syncSequenceRef.current + 1;
    syncSequenceRef.current = currentSequence;
    setIsSyncing(true);
    setSyncError(null);

    let retryTimeout: number | undefined;

    const buildPayloads = async () => {
      const inputs = syncInputsRef.current;
      const split = splitAudienceSelection(
        inputs.selectedAudiences,
        inputs.segments,
        inputs.lists
      );
      // ("All contacts" short-circuits to empty tags, so this is a no-op.)
      const tagProfileIds = await resolveTagsToProfileIds(split.tagNames);
      return {
        audience: buildAudiencePayload(
          split,
          tagProfileIds,
          inputs.excludeInternal
        ),
        // Same builder as the Continue flush, so both write identical JSON.
        tracking: buildTrackingPayload(form.getValues()),
      };
    };

    const run = async (attempt: number) => {
      const payloads = await buildPayloads();
      if (syncSequenceRef.current !== currentSequence) return;
      const isFirstRun = !hasSeededSyncRef.current;
      if (isFirstRun) {
        seedAudienceSyncCache(campaignId, payloads.audience, payloads.tracking);
        hasSeededSyncRef.current = true;
      }
      try {
        const { estimate } = await syncAudienceSettings(campaignId, {
          ...payloads,
          forceEstimate: isFirstRun,
        });
        if (syncSequenceRef.current !== currentSequence) return;
        if (estimate) {
          setEstimatedRecipients(getEstimatedRecipientsValue(estimate));
          setEstimateBreakdown(estimate);
          // Hydrate the stored policy once, then leave it to the sender -
          // after that the server is echoing back what we just sent it.
          if (!hasSeededInternalRef.current) {
            hasSeededInternalRef.current = true;
            if (typeof estimate.excludeInternal === "boolean") {
              setExcludeInternal(estimate.excludeInternal);
            }
          }
        }
        setIsSyncing(false);
      } catch (error) {
        if (syncSequenceRef.current !== currentSequence) return;
        if (isRateLimitError(error) && attempt === 0) {
          retryTimeout = window.setTimeout(() => {
            run(1).catch(() => undefined);
          }, SYNC_RATE_LIMIT_RETRY_MS);
          return;
        }
        setSyncError(
          error instanceof Error
            ? error.message
            : "Failed to sync audience settings"
        );
        setIsSyncing(false);
      }
    };

    const timeout = window.setTimeout(() => {
      run(0).catch(() => undefined);
    }, SYNC_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timeout);
      if (retryTimeout !== undefined) window.clearTimeout(retryTimeout);
    };
  }, [
    campaignId,
    canSync,
    selectionKey,
    segmentsKey,
    profileOptionsKey,
    smartSending,
    windowOverride,
    trackingParameters,
    utmKey,
    excludeInternal,
    sendToUnengaged,
    form,
  ]);

  // Drop the server estimate the instant the selection changes. The autosync
  // that recomputes it is debounced and may wait out a rate-limit window, so
  // without this the previous selection's number would linger on screen.
  // Clearing it hands the display back to the instant local figure; the server
  // value replaces it again when it arrives for the current selection.
  useEffect(() => {
    setEstimatedRecipients(null);
    setEstimateBreakdown(null);
    // Deliberately keyed on the selection signatures only - not on tracking /
    // exclusion toggles, which don't change who is in the audience.
  }, [selectionKey, segmentsKey, profileOptionsKey]);

  const toggleExcludeInternal = useCallback(
    () => setExcludeInternal((v) => !v),
    []
  );

  return {
    estimatedRecipients,
    estimateBreakdown,
    excludeInternal,
    toggleExcludeInternal,
    isSyncing,
    syncError,
  };
}
