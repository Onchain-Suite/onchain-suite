import { Alert02Icon, ShieldCheckIcon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { Icon } from "@/components/common";

import type { SendTab } from "@/campaigns/constants/audience-step";

interface AudienceNoticesProps {
  sendTab: SendTab;
  isWalletChannel: boolean;
  segmentsError?: string | null;
  syncError: string | null;
  missingEmailCount: number | null;
  totalRecipientCount: number | null;
}

/** Hints, errors and the skipped-recipients banner under the picker. */
export const AudienceNotices = memo(function AudienceNotices({
  sendTab,
  isWalletChannel,
  segmentsError,
  syncError,
  missingEmailCount,
  totalRecipientCount,
}: AudienceNoticesProps) {
  return (
    <>
      <p className="text-xs text-muted-foreground">
        {isWalletChannel
          ? "Overlapping wallets are only messaged once."
          : "Overlapping contacts are only emailed once."}
      </p>

      {segmentsError ? (
        <p className="text-xs text-warning">
          Failed to load saved segments: {segmentsError}
        </p>
      ) : null}
      {syncError ? (
        <p className="text-xs text-warning">
          Failed to sync audience settings: {syncError}
        </p>
      ) : null}

      {!isWalletChannel &&
      missingEmailCount !== null &&
      missingEmailCount > 0 &&
      totalRecipientCount !== null ? (
        <div className="flex gap-2 rounded-xl border border-warning/30 bg-warning/10 p-3 text-sm text-warning">
          <Icon icon={Alert02Icon} className="size-5 shrink-0" />
          <p>
            {`${missingEmailCount.toLocaleString()} of ${totalRecipientCount.toLocaleString()} recipient${
              totalRecipientCount === 1 ? "" : "s"
            } don't have an email address and will be skipped. `}
            Switch to <span className="font-medium">In-app push</span> to reach
            more.
          </p>
        </div>
      ) : null}

      {sendTab === "contacts" ? (
        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <Icon
            icon={ShieldCheckIcon}
            className="mt-0.5 size-4 shrink-0 text-primary"
          />
          Recipients are matched through ZK-verified identity links. You send to
          them without their wallet identity ever being exposed to you.
        </p>
      ) : null}
    </>
  );
});
