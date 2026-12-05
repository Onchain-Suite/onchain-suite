"use client";

import { useMemo, useState } from "react";
import { useWatch } from "react-hook-form";

import { Form } from "@/components/ui/form";

import { useActiveTimezone } from "@/hooks/client/use-timezones";
import { useOrgSwitcherContext } from "@/layout/components/org-switcher-context";

import { AudienceStep } from "@/campaigns/components/campaign-form/audience-step";
import { CampaignPreviewStep } from "@/campaigns/components/campaign-form/preview/campaign-preview-step";
import { BootstrapNotice } from "@/campaigns/components/campaign-form/shell/bootstrap-notice";
import { CampaignFormHeader } from "@/campaigns/components/campaign-form/shell/campaign-form-header";
import { ConfirmationStep } from "@/campaigns/components/campaign-form/shell/confirmation-step";
import { FormDefaultsSync } from "@/campaigns/components/campaign-form/shell/form-defaults-sync";
import { MessageStepSwitch } from "@/campaigns/components/campaign-form/shell/message-step-switch";
import { SendConfirm } from "@/campaigns/components/campaign-form/shell/send-confirm";
import { WizardFooter } from "@/campaigns/components/campaign-form/shell/wizard-footer";
import { WizardSummaryPanel } from "@/campaigns/components/campaign-form/shell/wizard-summary-panel";
import { WizardStepRail } from "@/campaigns/components/campaign-form/wizard-step-rail";
import {
  EMPTY_LISTS,
  EMPTY_SEGMENTS,
} from "@/campaigns/constants/campaign-form";
import { useCampaignAutosave } from "@/campaigns/hooks/use-campaign-autosave";
import { useCampaignBootstrap } from "@/campaigns/hooks/use-campaign-bootstrap";
import { useCampaignForm } from "@/campaigns/hooks/use-campaign-form";
import {
  useAudienceSources,
  useSenderAccess,
} from "@/campaigns/hooks/use-campaign-form-queries";
import { useCampaignHydration } from "@/campaigns/hooks/use-campaign-hydration";
import { useCampaignOrg } from "@/campaigns/hooks/use-campaign-org";
import {
  useCampaignUrl,
  useUrlPrefill,
} from "@/campaigns/hooks/use-campaign-url";
import { useInAppReadiness } from "@/campaigns/hooks/use-inapp-readiness";
import {
  reportInvalidForm,
  useLaunchCampaign,
} from "@/campaigns/hooks/use-launch-campaign";
import { useWizardNavigation } from "@/campaigns/hooks/use-wizard-navigation";
import { useWizardStep } from "@/campaigns/hooks/use-wizard-step";
import { getChannelFlags } from "@/campaigns/utils/channel-flags";
import {
  derivePushAppDomain,
  derivePushBrandMark,
} from "@/campaigns/utils/wizard-summary";
import { useEmailSaveBlock } from "@/presend";
import { EmailSaveBlockedBanner, PresendDialog } from "@/presend/client";

/**
 * The create-campaign wizard: 1 Audience & tracking, 2 Template & message,
 * 3 Preview & send. This page only composes the steps and owns the few things
 * more than one of them needs (step, draft id, estimate). Each field a step
 * shows is subscribed to inside that step, so typing never re-renders the page.
 */
export function CreateCampaignPage() {
  const { timezone: activeTimezone } = useActiveTimezone();
  const { safeSearchParams, initialStep, initialCampaignFromUrl } =
    useCampaignUrl();
  const form = useCampaignForm();
  const { session, organizationId, orgHeaders } = useCampaignOrg();
  const { currentStep, setCurrentStep, currentStepRef } =
    useWizardStep(initialStep);
  const [showConfirmation, setShowConfirmation] = useState(false);
  // Lifted from AudienceStep so the summary rail shows the estimate on every step.
  const [wizEstimate, setWizEstimate] = useState<number | null>(null);

  const {
    campaignId,
    isBootstrappingCampaign,
    bootstrapError,
    retryBootstrap,
  } = useCampaignBootstrap({
    form,
    initialCampaignFromUrl,
    safeSearchParams,
    currentStepRef,
  });
  // The email editor refused to save this campaign's latest design; sending
  // now would ship the previous one, so the send waits until it clears.
  const emailSaveBlock = useEmailSaveBlock({
    campaignIds: campaignId ? [campaignId] : [],
  });
  const {
    isHydratingCampaign,
    hasHydratedCampaign,
    audienceHydrationOk,
    contentHydrationOk,
  } = useCampaignHydration({
    form,
    campaignId,
    initialCampaignFromUrl,
    activeTimezone,
  });
  useCampaignAutosave({
    form,
    campaignId,
    isHydrating: isHydratingCampaign,
    isBootstrapping: isBootstrappingCampaign,
    currentStepRef,
    activeTimezone,
  });
  useUrlPrefill(form, safeSearchParams);

  const {
    verifiedSenderIdentities,
    senderIdentitiesLoading,
    canSendEmail,
    canLaunchCampaigns,
  } = useSenderAccess(organizationId, orgHeaders, session);
  const { segmentsQuery, tagsQuery, listsQuery } =
    useAudienceSources(organizationId);
  const segments = segmentsQuery.data ?? EMPTY_SEGMENTS;

  // The channel changes rarely; every other field is watched in its own leaf.
  const channel = useWatch({ control: form.control, name: "channel" });
  const flags = useMemo(() => getChannelFlags(channel), [channel]);

  // In-app delivery readiness (web SDK keys/origins + mobile APNs/FCM). Drives
  // the setup notice in the composer and the launch guard. Only fetched for
  // in-app campaigns.
  const { readiness: inAppReadiness, isLoading: inAppReadinessLoading } =
    useInAppReadiness(organizationId, flags.isPush);

  // Org identity for the in-app preview: never a generic placeholder.
  const { activeOrg } = useOrgSwitcherContext();
  const pushAppDomain = useMemo(
    () => derivePushAppDomain(verifiedSenderIdentities, activeOrg),
    [verifiedSenderIdentities, activeOrg]
  );
  const pushBrandMark = useMemo(
    () => derivePushBrandMark(activeOrg?.name),
    [activeOrg?.name]
  );

  const { handleNext, handleBack } = useWizardNavigation({
    form,
    campaignId,
    bootstrapError,
    safeSearchParams,
    currentStep,
    setCurrentStep,
    segments,
  });

  const {
    presendGate,
    dmSend,
    showSendConfirm,
    setShowSendConfirm,
    isLaunching,
    onSubmit,
    performLaunch,
  } = useLaunchCampaign({
    form,
    campaignId,
    canLaunchCampaigns,
    emailSaveBlock,
    inAppReadiness,
    activeTimezone,
    onLaunched: () => setShowConfirmation(true),
  });

  return (
    <div className="min-h-screen bg-background font-sans -mt-[20px] z-2">
      <PresendDialog {...presendGate.dialogProps} />
      <SendConfirm
        form={form}
        flags={flags}
        estimate={wizEstimate}
        activeTimezone={activeTimezone}
        open={showSendConfirm}
        onOpenChange={setShowSendConfirm}
        isLaunching={isLaunching}
        onConfirm={performLaunch}
      />
      {dmSend.dialog}
      <FormDefaultsSync
        form={form}
        verifiedSenderIdentities={verifiedSenderIdentities}
        activeTimezone={activeTimezone}
      />
      <CampaignFormHeader form={form} campaignId={campaignId} />

      {/* Main Content */}
      <div className="container mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit, reportInvalidForm)}>
            {!showConfirmation ? (
              <div className="grid gap-6 lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)_minmax(0,320px)] lg:items-start lg:gap-8">
                <WizardStepRail
                  currentStep={currentStep}
                  onStepClick={setCurrentStep}
                />
                <div className="min-w-0">
                  <div className="rounded-2xl border border-border bg-card shadow-sm transition-all duration-300">
                    {!campaignId && (
                      <BootstrapNotice
                        bootstrapError={bootstrapError}
                        onRetry={retryBootstrap}
                      />
                    )}
                    {currentStep === 1 && (
                      <AudienceStep
                        form={form}
                        campaignId={campaignId}
                        canSync={
                          Boolean(campaignId) &&
                          hasHydratedCampaign &&
                          !isHydratingCampaign &&
                          !isBootstrappingCampaign &&
                          // Don't autosync over an audience/tracking load that
                          // failed and left the form at empty defaults.
                          audienceHydrationOk
                        }
                        tags={tagsQuery.data ?? EMPTY_LISTS}
                        lists={listsQuery.data ?? EMPTY_LISTS}
                        segments={segments}
                        segmentsLoading={segmentsQuery.isLoading}
                        segmentsError={
                          segmentsQuery.error instanceof Error
                            ? segmentsQuery.error.message
                            : null
                        }
                        onEstimateChange={setWizEstimate}
                      />
                    )}
                    {currentStep === 2 && (
                      <MessageStepSwitch
                        form={form}
                        campaignId={campaignId}
                        flags={flags}
                        isHydrating={isHydratingCampaign}
                        pushAppDomain={pushAppDomain}
                        pushBrandMark={pushBrandMark}
                        inAppReadiness={inAppReadiness}
                        inAppReadinessLoading={inAppReadinessLoading}
                        verifiedSenderIdentities={verifiedSenderIdentities}
                        senderIdentitiesLoading={senderIdentitiesLoading}
                        canSendEmail={canSendEmail}
                      />
                    )}
                    {currentStep === 3 && (
                      <CampaignPreviewStep
                        form={form}
                        campaignId={campaignId}
                        canLaunch={
                          canLaunchCampaigns &&
                          !isBootstrappingCampaign &&
                          // Launch saves content + template from the form; block
                          // until the saved content loaded successfully so a
                          // launch can't persist an empty over it.
                          !isHydratingCampaign &&
                          contentHydrationOk
                        }
                        onEditStep={setCurrentStep}
                        estimatedRecipients={wizEstimate}
                        appDomain={pushAppDomain}
                        brandMark={pushBrandMark}
                      />
                    )}

                    <EmailSaveBlockedBanner
                      block={emailSaveBlock}
                      className="mx-4 mb-4 sm:mx-6"
                    />

                    <WizardFooter
                      form={form}
                      currentStep={currentStep}
                      campaignId={campaignId}
                      isBootstrapping={isBootstrappingCampaign}
                      isHydrating={isHydratingCampaign}
                      audienceHydrationOk={audienceHydrationOk}
                      contentHydrationOk={contentHydrationOk}
                      canLaunchCampaigns={canLaunchCampaigns}
                      estimate={wizEstimate}
                      emailSaveBlock={emailSaveBlock}
                      onBack={handleBack}
                      onNext={handleNext}
                    />
                  </div>
                </div>
                <WizardSummaryPanel
                  form={form}
                  organizationId={organizationId}
                  flags={flags}
                  estimate={wizEstimate}
                />
              </div>
            ) : (
              <ConfirmationStep form={form} />
            )}
          </form>
        </Form>
      </div>
    </div>
  );
}
