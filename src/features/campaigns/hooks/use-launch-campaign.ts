"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FieldErrors, UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import { campaignKeys } from "@/campaigns/campaigns.queries";
import { campaignsService } from "@/campaigns/campaigns.service";
import {
  INAPP_PUSH_NOBODY,
  INAPP_PUSH_NOT_READY,
  MOBILE_PUSH_NOT_READY,
  SENDER_VERIFICATION_HREF,
  SMS_SEND_COPY,
  WHATSAPP_SEND_COPY,
} from "@/campaigns/constants/campaign-form";
import { dmChannelFor, useDmSend } from "@/campaigns/dm-send/use-dm-send";
import { socialSender } from "@/campaigns/social-send";
import type { ChannelSendCopy } from "@/campaigns/types/campaign-form";
import type { InAppReadiness } from "@/campaigns/utils/inapp-readiness";
import { placementDeliverable } from "@/campaigns/utils/inapp-readiness";
import { parseSenderNotVerified } from "@/campaigns/utils/launch-errors";
import {
  channelSendOutcome,
  inAppPushSuccessMessage,
} from "@/campaigns/utils/launch-outcome";
import { persistCampaignContent } from "@/campaigns/utils/persist-campaign-content";
import { computeScheduleUtcIso } from "@/campaigns/utils/schedule";
import type { CampaignFormData } from "@/campaigns/validations";
import {
  EMAIL_SAVE_BLOCKED_REASON,
  type EmailSaveBlock,
  isPresendStopped,
  otherValidationErrors,
  requestErrorMessage,
  toPresendResult,
  usePresendGate,
} from "@/presend";

export interface LaunchCampaignParams {
  form: UseFormReturn<CampaignFormData>;
  campaignId: string | undefined;
  canLaunchCampaigns: boolean;
  emailSaveBlock: EmailSaveBlock | null;
  inAppReadiness: InAppReadiness;
  activeTimezone: string;
  onLaunched: () => void;
}

/** Show the first blocking field error: handleSubmit swallows schema failures
 *  otherwise, and the send button would appear dead. */
export function reportInvalidForm(errors: FieldErrors<CampaignFormData>): void {
  for (const value of Object.values(errors)) {
    const message =
      value && typeof value === "object" && "message" in value
        ? (value as { message?: unknown }).message
        : undefined;
    if (typeof message === "string" && message.trim().length > 0) {
      toast.error(message);
      return;
    }
  }
  toast.error("Please complete the required fields before sending.");
}

/**
 * Launch the campaign. The submit button opens the confirm dialog (or the DM
 * consent dialog); the real send fires from `performLaunch`. Each channel has
 * its own send path: in-app push, social broadcasts, WhatsApp / SMS queues, and
 * the email render/validate/presend/launch pipeline.
 */
export function useLaunchCampaign({
  form,
  campaignId,
  canLaunchCampaigns,
  emailSaveBlock,
  inAppReadiness,
  activeTimezone,
  onLaunched,
}: LaunchCampaignParams) {
  const router = useRouter();
  const queryClient = useQueryClient();
  // Pre-send guard: the submit button opens this; the real launch only fires
  // once the user confirms. `isLaunching` drives the dialog's confirm spinner.
  const [showSendConfirm, setShowSendConfirm] = useState(false);
  const [isLaunching, setIsLaunching] = useState(false);
  const presendGate = usePresendGate();
  const dmSend = useDmSend(onLaunched);

  const refreshCampaigns = () =>
    queryClient.invalidateQueries({ queryKey: campaignKeys.all });

  // RHF validation gates opening the confirm dialog; the real send only fires
  // from the dialog's confirm action (performLaunch below).
  const onSubmit = (_data: CampaignFormData) => {
    if (!campaignId) {
      toast.error("Missing campaign id.");
      return;
    }
    if (!canLaunchCampaigns) {
      toast.error("Your role cannot launch campaigns for this organization.");
      return;
    }
    // Telegram, and X / Discord DMs: the consent dialog is the confirmation.
    const dm = dmChannelFor(form.getValues());
    if (dm)
      return dmSend.open(campaignId, dm, () =>
        persistCampaignContent(campaignId, form.getValues())
      );
    setShowSendConfirm(true);
  };

  /** In-app push bypasses the email pipeline: it fans out immediately to the
   *  audience's wallet-reachable contacts (no scheduled push sends). */
  const launchInAppPush = async (id: string, data: CampaignFormData) => {
    // Guard: don't attempt a send on a channel we positively know is
    // unconfigured. "unknown" readiness (e.g. a non-admin who can't read the
    // setup) does NOT block - the backend stays the final authority.
    const isMobilePush = data.pushPlacement === "mobile-push";
    if (!placementDeliverable(inAppReadiness, isMobilePush)) {
      toast.warning(
        isMobilePush ? MOBILE_PUSH_NOT_READY : INAPP_PUSH_NOT_READY
      );
      return;
    }
    await campaignsService.ensureChannels(id, ["inapp"]).catch(() => undefined);
    const result = await campaignsService.sendInAppPush(id);
    const recipients = result.recipientCount ?? 0;
    const deliveredNow = result.deliveredNowCount ?? 0;
    // Refresh the list + this campaign so the run (and any status change)
    // are reflected instead of leaving a stale draft row on screen.
    await refreshCampaigns();
    // A 2xx with zero recipients is NOT a send - the audience resolved to no
    // wallet-reachable contacts. Say so plainly instead of a false "sent",
    // and don't advance to the "done" screen.
    if (recipients === 0) {
      toast.warning(INAPP_PUSH_NOBODY);
      return;
    }
    toast.success(inAppPushSuccessMessage(recipients, deliveredNow));
    onLaunched();
  };

  /** WhatsApp / SMS: the backend queues the send and answers 202 straight away
   *  (it goes out on the workers, so a large audience never runs inside this
   *  request). An older backend still answers with synchronous counts. */
  const launchQueuedChannel = async (
    id: string,
    channel: "whatsapp" | "sms",
    copy: ChannelSendCopy
  ) => {
    await campaignsService.ensureChannels(id, [channel]).catch(() => undefined);
    const result =
      channel === "whatsapp"
        ? await campaignsService.sendWhatsApp(id)
        : await campaignsService.sendSms(id);
    await refreshCampaigns();
    const outcome = channelSendOutcome(result, copy);
    toast[outcome.level](outcome.message);
    if (outcome.done) onLaunched();
  };

  /** Email: schedule, enable the channel, validate, run the pre-send review,
   *  then launch. */
  const launchEmail = async (id: string, data: CampaignFormData) => {
    const scheduleDateIso = computeScheduleUtcIso(data, activeTimezone);
    await campaignsService.updateSchedule(id, {
      sendOption: data.sendOption,
      scheduleDate: scheduleDateIso,
      scheduleTime:
        data.sendOption === "schedule" ? data.scheduleTime : undefined,
      timezone: activeTimezone,
    });

    // The validator requires at least one enabled channel; nothing else in
    // the email flow sets channelsUsed, so enable EMAIL here. Non-fatal -
    // if it fails, validation below reports the real state.
    await campaignsService.ensureChannels(id, ["email"]).catch(() => undefined);

    const validation = await campaignsService.validateCampaign(id);
    // A pre-send block also makes validation fail; the gate below shows it
    // with its fix, so only the other validation failures toast here.
    const validatedPresend = toPresendResult(validation?.presend);
    // `source: "presend"` entries are copies of the blocks the review
    // shows; everything else is an ordinary validation failure.
    const otherErrors = otherValidationErrors(validation?.errors);
    if (!validation?.valid && !validatedPresend?.blocked) {
      toast.error(
        otherErrors.length > 0
          ? `Campaign is not ready: ${otherErrors.slice(0, 3).join(" • ")}`
          : "Campaign is not ready to launch."
      );
      return;
    }

    // Validate already ran the full pre-send check unless the backend flag
    // is off (legacy mode); only then ask the dedicated endpoint. Launch is
    // authoritative either way: its 409/422 re-open the review.
    setShowSendConfirm(false);
    await presendGate.run({
      action: "send",
      otherErrors,
      preflight: () =>
        validatedPresend?.mode === "full"
          ? Promise.resolve(validatedPresend)
          : campaignsService.getPresendCheck(id),
      attempt: (ack) => campaignsService.launchCampaign(id, undefined, ack),
    });
    onLaunched();
  };

  const reportLaunchError = (e: unknown) => {
    // Blocked or cancelled at the pre-send review: the dialog said why.
    if (isPresendStopped(e)) return;
    // An unverified sender domain is the one launch failure the user can
    // fix themselves - point them at the verification flow rather than
    // showing a raw backend string.
    const senderIssue = parseSenderNotVerified(e);
    if (senderIssue) {
      const label = senderIssue.domain || senderIssue.sender;
      toast.error(
        label
          ? `Verify ${label} before sending.`
          : "Verify your sender domain before sending.",
        {
          description: senderIssue.sender
            ? `${senderIssue.sender} isn't verified for this organization yet.`
            : undefined,
          action: {
            label: "Verify domain",
            onClick: () => router.push(SENDER_VERIFICATION_HREF),
          },
          duration: 10_000,
        }
      );
      return;
    }
    toast.error(requestErrorMessage(e, "Failed to launch campaign"));
  };

  const performLaunch = async () => {
    if (!campaignId) {
      toast.error("Missing campaign id.");
      return;
    }
    if (emailSaveBlock) {
      toast.error(EMAIL_SAVE_BLOCKED_REASON);
      return;
    }
    if (!canLaunchCampaigns) {
      toast.error("Your role cannot launch campaigns for this organization.");
      return;
    }

    setIsLaunching(true);
    try {
      const data = form.getValues();

      // The message and template now live on this final step, so persist them
      // before sending. Audience/tracking was saved on step 1 (Continue +
      // the audience step's autosync), so it isn't re-sent here.
      await persistCampaignContent(campaignId, data);

      if (data.channel === "in-app-push") {
        await launchInAppPush(campaignId, data);
        return;
      }

      // A post, cast or notification on a social channel (not a DM).
      const social = socialSender(data);
      if (social) {
        const outcome = await social(campaignId);
        await refreshCampaigns();
        toast[outcome.level](outcome.message);
        if (outcome.done) onLaunched();
        return;
      }

      if (data.channel === "whatsapp") {
        await launchQueuedChannel(campaignId, "whatsapp", WHATSAPP_SEND_COPY);
        return;
      }

      if (data.channel === "sms") {
        await launchQueuedChannel(campaignId, "sms", SMS_SEND_COPY);
        return;
      }

      await launchEmail(campaignId, data);
    } catch (e) {
      reportLaunchError(e);
    } finally {
      setIsLaunching(false);
      setShowSendConfirm(false);
    }
  };

  return {
    presendGate,
    dmSend,
    showSendConfirm,
    setShowSendConfirm,
    isLaunching,
    onSubmit,
    performLaunch,
  };
}
