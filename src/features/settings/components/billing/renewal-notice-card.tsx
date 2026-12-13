"use client";

import { Button } from "@/components/ui/button";

import { SettingsCard } from "../settings-card";
import { useRenewalNotice } from "@/settings/hooks/use-renewal-notice";

/**
 * Shown only to a workspace that still renews through our own invoices: the
 * offer to put that renewal on a subscription at the price it already pays.
 *
 * It renders nothing while the answer is loading, when the workspace cannot be
 * moved, and when the read fails. The page is whole without it.
 */
export function RenewalNoticeCard() {
  const { notice, isPending, subscribe } = useRenewalNotice();
  if (!notice) return null;

  return (
    <SettingsCard
      title={notice.title}
      action={
        <Button size="sm" disabled={isPending} onClick={() => subscribe()}>
          {isPending ? "Redirecting…" : notice.actionLabel}
        </Button>
      }
    >
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
        {notice.body}
      </p>
    </SettingsCard>
  );
}

export default RenewalNoticeCard;
