import { DEFAULT_PENDING_DAILY_CAP } from "../constants/sending-approval-banner";
import type { SendingApproval } from "../contracts";
import { approvalApplies } from "./sending-approval";

/** The banner is only for a gated workspace still waiting on review. */
export const showsPendingBanner = (
  approval: SendingApproval | null | undefined
): approval is SendingApproval =>
  approvalApplies(approval) && approval?.status === "pending_review";

/** Marketing emails a day allowed until approval. */
export const pendingDailyCap = (approval: SendingApproval): number =>
  approval.limits.dailyMarketingCap ??
  approval.limits.pendingDailyMarketingCap ??
  DEFAULT_PENDING_DAILY_CAP;
