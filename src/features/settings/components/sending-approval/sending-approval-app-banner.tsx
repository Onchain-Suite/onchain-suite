"use client";

import { Cancel01Icon, Clock01Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";

import { Icon } from "@/components/common";

import { SENDING_BANNER_DISMISS_KEY } from "@/settings/constants/sending-approval-banner";
import { useSendingApproval } from "@/settings/hooks/use-sending-approval";
import { useSessionDismissal } from "@/settings/hooks/use-session-dismissal";
import { SENDING_APPROVAL_HREF } from "@/settings/utils/sending-approval";
import {
  pendingDailyCap,
  showsPendingBanner,
} from "@/settings/utils/sending-approval-banner";

/**
 * App-wide strip while the workspace waits for sending approval. Dismissing
 * hides it for this browser session only, so the limit is never forgotten
 * for good. The settings page keeps the full status either way.
 */
export function SendingApprovalAppBanner() {
  const { data: approval } = useSendingApproval();
  const { dismissed, dismiss } = useSessionDismissal(
    SENDING_BANNER_DISMISS_KEY
  );

  if (!showsPendingBanner(approval) || dismissed) return null;

  return (
    <div
      role="status"
      className="flex items-center gap-3 border-b border-warning/30 bg-warning-bg px-4 py-2 text-sm text-warning"
    >
      <Icon icon={Clock01Icon} className="size-4 shrink-0" />
      <p className="min-w-0 flex-1">
        You can send up to {pendingDailyCap(approval).toLocaleString()}{" "}
        marketing emails a day until we approve your account.{" "}
        <Link href={SENDING_APPROVAL_HREF} className="font-medium underline">
          Complete your sending profile
        </Link>
      </p>
      <button
        type="button"
        aria-label="Dismiss"
        className="shrink-0 rounded p-1 hover:bg-warning/20"
        onClick={dismiss}
      >
        <Icon icon={Cancel01Icon} className="size-4" />
      </button>
    </div>
  );
}
