"use client";

import { memo } from "react";
import type { UseFormReturn } from "react-hook-form";

import { UnengagedContactsToggle } from "@/components/common/unengaged-contacts";

import { AudienceNotices } from "@/campaigns/components/campaign-form/audience/audience-notices";
import { AudienceTabPanel } from "@/campaigns/components/campaign-form/audience/audience-tab-panel";
import { ExclusionsPanel } from "@/campaigns/components/campaign-form/audience/exclusions-panel";
import { SelectionFooter } from "@/campaigns/components/campaign-form/audience/selection-footer";
import { SendTabs } from "@/campaigns/components/campaign-form/audience/send-tabs";
import { SmartSendingCard } from "@/campaigns/components/campaign-form/audience/smart-sending-card";
import { UtmTrackingCard } from "@/campaigns/components/campaign-form/audience/utm-tracking-card";
import { HoldoutNote } from "@/campaigns/components/campaign-form/holdout-note";
import { SendAsSelector } from "@/campaigns/components/campaign-form/send-as-selector";
import { useAudienceStep } from "@/campaigns/hooks/use-audience-step";
import type { List, Segment } from "@/campaigns/types";
import type { CampaignFormData } from "@/campaigns/validations";

interface AudienceStepProps {
  form: UseFormReturn<CampaignFormData>;
  campaignId?: string | null;
  canSync?: boolean;
  lists?: List[];
  /** Audience tags as pickable pseudo-lists (`tag:<name>` ids). */
  tags?: List[];
  segments?: Segment[];
  segmentsLoading?: boolean;
  segmentsError?: string | null;
  /** Lifts the live recipient estimate up so the wizard summary rail can show
   * it on every step. */
  onEstimateChange?: (value: number | null) => void;
}

export const AudienceStep = memo(function AudienceStep({
  form,
  campaignId,
  canSync = false,
  lists = [],
  tags = [],
  segments = [],
  segmentsLoading = false,
  segmentsError,
  onEstimateChange,
}: AudienceStepProps) {
  const step = useAudienceStep({
    form,
    campaignId,
    canSync,
    lists,
    tags,
    segments,
    onEstimateChange,
  });
  const { options, queries, sync, handlers } = step;

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">
          Who gets this?
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick a channel, then choose segments, lists, tags, contacts, or
          everyone.
        </p>
      </div>

      <SendAsSelector
        channel={step.channel}
        onChange={handlers.setChannel}
        isConnected={step.channelConnections.isConnected}
        loading={step.channelConnections.loading}
      />

      <div className="space-y-3">
        <p className="text-sm font-medium text-foreground">Send to</p>
        <SendTabs value={step.sendTab} onChange={step.setSendTab} />

        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <AudienceTabPanel
            sendTab={step.sendTab}
            isWalletChannel={step.isWalletChannel}
            isTelegram={step.isTelegram}
            isPush={step.isPush}
            selectedAudiences={step.selectedAudiences}
            allSelected={step.allSelected}
            everyoneReachable={step.everyoneReachable}
            segments={options.segmentsWithReach}
            segmentsLoading={segmentsLoading}
            lists={options.listsWithReach}
            tags={options.tagsWithReach}
            contacts={queries.contacts}
            contactsLoading={queries.contactsLoading}
            contactSearch={step.contactSearch}
            onContactSearch={step.setContactSearch}
            onToggle={handlers.toggleSelection}
            onToggleEveryone={handlers.toggleEveryone}
          />
          <SelectionFooter
            allSelected={step.allSelected}
            tabSelected={step.tabCounts.selected}
            tabTotal={step.tabCounts.total}
            isSyncing={sync.isSyncing}
            selectedCount={step.selectedCount}
            onClear={handlers.clearSelection}
          />
        </div>

        <AudienceNotices
          sendTab={step.sendTab}
          isWalletChannel={step.isWalletChannel}
          segmentsError={segmentsError}
          syncError={sync.syncError}
          missingEmailCount={step.missingEmailCount}
          totalRecipientCount={step.totalRecipientCount}
        />
      </div>

      <HoldoutNote eligible={step.displayedEstimatedRecipients} />

      <ExclusionsPanel
        exclusions={step.exclusions}
        totalRecipientCount={step.totalRecipientCount}
        everyoneReachable={step.everyoneReachable}
        onToggleInternal={sync.toggleExcludeInternal}
      />

      <SmartSendingCard
        form={form}
        smartSendingWindow={queries.smartSendingWindow}
      />

      {!step.isWalletChannel ? (
        <UnengagedContactsToggle
          checked={step.sendToUnengaged}
          excludedCount={step.sunsetExcludedCount}
          onChange={handlers.setSendToUnengaged}
        />
      ) : null}

      <UtmTrackingCard form={form} />
    </div>
  );
});
