import type { CampaignChannelSendResult } from "@/campaigns/campaigns.service";
import type { ChannelSendCopy } from "@/campaigns/types/campaign-form";

export type LaunchToastLevel = "success" | "warning" | "error";

export interface LaunchOutcome {
  level: LaunchToastLevel;
  message: string;
  /** Whether to advance to the "done" screen. */
  done: boolean;
}

const walletCount = (sent: number) => `${sent} wallet${sent === 1 ? "" : "s"}`;

/**
 * Interpret a WhatsApp / SMS send. The backend queues the send and answers 202
 * (an older backend still answers with synchronous counts); a 2xx with
 * `ok:false` and nothing sent is a failure, and nothing sent is not a "sent".
 */
export function channelSendOutcome(
  result: CampaignChannelSendResult,
  copy: ChannelSendCopy
): LaunchOutcome {
  const sent = result.sent ?? 0;
  if (result.status === "queued") {
    return { level: "success", message: copy.queued, done: true };
  }
  if (result.ok === false && sent === 0) {
    return {
      level: "error",
      message: result.message ?? result.reason ?? copy.failedFallback,
      done: false,
    };
  }
  if (sent === 0) {
    return { level: "warning", message: copy.nobody, done: false };
  }
  return {
    level: "success",
    message: `${copy.sentSubject} sent to ${walletCount(sent)}.`,
    done: true,
  };
}

/** The in-app push summary line. */
export function inAppPushSuccessMessage(
  recipients: number,
  deliveredNow: number
): string {
  return `Push sent to ${walletCount(recipients)} (${deliveredNow} delivered live).`;
}
