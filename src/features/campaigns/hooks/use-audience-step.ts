"use client";

import { useEffect, useMemo, useState } from "react";
import type { UseFormReturn } from "react-hook-form";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import type { CampaignAudienceEstimate } from "@/campaigns/campaigns.service";
import type { SendTab } from "@/campaigns/constants/audience-step";
import { useAudienceStepFormValues } from "@/campaigns/hooks/use-audience-step-form-values";
import { useAudienceStepOptions } from "@/campaigns/hooks/use-audience-step-options";
import { useAudienceStepQueries } from "@/campaigns/hooks/use-audience-step-queries";
import { useAudienceStepSelection } from "@/campaigns/hooks/use-audience-step-selection";
import { useAudienceStepSync } from "@/campaigns/hooks/use-audience-step-sync";
import { useChannelConnections } from "@/campaigns/hooks/use-channel-connections";
import type { List, Segment } from "@/campaigns/types";
import {
  getEstimatedRecipientsFromSelection,
  isAllContactsSelected,
} from "@/campaigns/utils/audience";
import {
  asCount,
  countTab,
  pickDisplayedEstimate,
  resolveEveryoneReachable,
} from "@/campaigns/utils/audience-step-estimate";
import { buildExclusions } from "@/campaigns/utils/audience-step-exclusions";
import type { CampaignFormData } from "@/campaigns/validations";

export interface UseAudienceStepParams {
  form: UseFormReturn<CampaignFormData>;
  campaignId?: string | null;
  canSync: boolean;
  lists: List[];
  tags: List[];
  segments: Segment[];
  onEstimateChange?: (value: number | null) => void;
}

/** All logic of the audience step; the component only renders. */
export function useAudienceStep({
  form,
  campaignId,
  canSync,
  lists,
  tags,
  segments,
  onEstimateChange,
}: UseAudienceStepParams) {
  const { organizationId } = useAccountOrg();
  const values = useAudienceStepFormValues(form);
  const { channel, selectedAudiences, sendToUnengaged } = values;
  const isPush = channel === "in-app-push";
  const isTelegram = channel === "telegram";
  // Every channel except email is the non-email (wallet-reachable) audience
  // path: in-app push, Telegram, Discord, WhatsApp, X and Farcaster. Broadcast
  // channels (Discord/X/Farcaster) ignore the audience on send (they post once),
  // but the step still takes this path so no email sender/inbox assumptions
  // apply.
  const isWalletChannel = channel !== "email";
  const channelConnections = useChannelConnections();

  const [sendTab, setSendTab] = useState<SendTab>("everyone");
  // Debounced server-side contact search, lifted from the picker leaf (which
  // owns the keystroke-level draft).
  const [contactSearch, setContactSearch] = useState("");

  const queries = useAudienceStepQueries({ organizationId, contactSearch });
  const { contacts, computedTagReach } = queries;
  const options = useAudienceStepOptions({
    segments,
    lists,
    tags,
    contacts,
    isWalletChannel,
    computedTagReach,
  });
  const sync = useAudienceStepSync({
    form,
    campaignId,
    canSync,
    values,
    segments,
    lists,
    profileOptions: options.profileOptions,
  });
  const { estimateBreakdown } = sync;

  const allSelected = isAllContactsSelected(selectedAudiences);
  const everyoneReachable = resolveEveryoneReachable({
    allSelected,
    isWalletChannel,
    estimateBreakdown,
    computedPushReachable: queries.computedPushReachable,
    computedEmailReachable: queries.computedEmailReachable,
    overview: queries.overview,
    audienceTotal: queries.audienceTotal,
  });

  const { profileOptions, tagsWithReach, segmentsWithReach } = options;
  const localEstimatedRecipients = useMemo(() => {
    // "Everyone" resolves to the whole reachable audience; the backend estimate
    // refines it, this is the immediate local figure.
    if (isAllContactsSelected(selectedAudiences)) {
      return everyoneReachable ?? 0;
    }
    return getEstimatedRecipientsFromSelection(
      selectedAudiences,
      [...profileOptions, ...tagsWithReach],
      segmentsWithReach
    );
  }, [
    profileOptions,
    tagsWithReach,
    segmentsWithReach,
    selectedAudiences,
    everyoneReachable,
  ]);
  const displayedEstimatedRecipients = pickDisplayedEstimate(
    sync.estimatedRecipients,
    localEstimatedRecipients
  );

  useEffect(() => {
    onEstimateChange?.(displayedEstimatedRecipients);
  }, [displayedEstimatedRecipients, onEstimateChange]);

  const handlers = useAudienceStepSelection({
    form,
    selectedAudiences,
    allSelected,
  });

  const tabCounts = countTab({
    sendTab,
    selectedAudiences,
    segments,
    lists,
    tags,
    contacts,
  });

  const exclusions = buildExclusions({
    estimateBreakdown,
    isWalletChannel,
    isPush,
    excludeInternal: sync.excludeInternal,
    sendToUnengaged,
  });

  return {
    channel,
    isPush,
    isTelegram,
    isWalletChannel,
    channelConnections,
    selectedAudiences,
    selectedCount: selectedAudiences.length,
    allSelected,
    sendToUnengaged,
    sendTab,
    setSendTab,
    setContactSearch,
    contactSearch,
    queries,
    options,
    sync,
    everyoneReachable,
    displayedEstimatedRecipients,
    tabCounts,
    exclusions,
    handlers,
    ...breakdownCounts(estimateBreakdown),
  };
}

function breakdownCounts(estimate: CampaignAudienceEstimate | null) {
  return {
    // `missingEmail` = selected contacts with no usable address: none at all,
    // or the synthetic @wallet.onchainsuite.local placeholder a wallet-only
    // contact carries. `totalWallets` is the whole selected audience, so the
    // copy says "recipients", and the banner only shows when someone is
    // actually skipped (never "0 of N").
    missingEmailCount: asCount(estimate?.missingEmail),
    totalRecipientCount: asCount(estimate?.totalWallets),
    // Unengaged (sunset) contacts the estimate skips. Default ON since 2026-11-22.
    sunsetExcludedCount: asCount(estimate?.sunsetExcluded),
  };
}
