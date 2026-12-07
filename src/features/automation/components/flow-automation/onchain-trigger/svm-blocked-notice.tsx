import { memo } from "react";

import type { SvmSupport } from "@/automation/utils/builder-catalog";

export interface SvmBlockedNoticeProps {
  verdict: Extract<SvmSupport, { supported: false }>;
}

/**
 * Solana, and this trigger has no verified program. Say so here rather than
 * letting the user configure a node that cannot bind.
 */
export const SvmBlockedNotice = memo(function SvmBlockedNotice({
  verdict,
}: SvmBlockedNoticeProps) {
  return (
    <div
      role="status"
      className="space-y-1.5 rounded-2xl border border-warning/30 bg-warning-bg p-3.5"
    >
      <div className="text-xs font-medium text-foreground">
        Not available on Solana
      </div>
      <p className="text-xs text-muted-foreground">{verdict.reason}</p>
    </div>
  );
});
