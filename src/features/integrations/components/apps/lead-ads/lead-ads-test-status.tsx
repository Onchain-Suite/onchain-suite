"use client";

import {
  CheckmarkCircle02Icon,
  Loading03Icon,
} from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { formatRelativeTime } from "@/lib/date";

import type { LeadAdsEndpoint } from "@/integrations/contracts";
import {
  type LeadAdsWait,
  leadAdsWaitState,
} from "@/integrations/utils/lead-ads";

export interface LeadAdsTestStatusProps {
  endpoint: LeadAdsEndpoint;
  waiting: LeadAdsWait;
  onCheckAgain: () => void;
}

/** Whether Google's "Send test data" has reached us yet, live. */
export function LeadAdsTestStatus({
  endpoint,
  waiting,
  onCheckAgain,
}: LeadAdsTestStatusProps) {
  const state = leadAdsWaitState(endpoint, waiting);

  if (state === "received") {
    const at = endpoint.lastTestAt ?? endpoint.lastDeliveryAt;
    return (
      <p
        role="status"
        className="inline-flex items-center gap-1.5 text-sm text-success"
      >
        <Icon icon={CheckmarkCircle02Icon} className="size-4" />
        {endpoint.deliveries > 0
          ? `Receiving leads: ${endpoint.deliveries.toLocaleString()} so far${at ? `, last ${formatRelativeTime(at)}` : ""}.`
          : `Test lead received${at ? ` ${formatRelativeTime(at)}` : ""}. You're set up.`}
      </p>
    );
  }

  if (state === "waiting") {
    return (
      <p
        role="status"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground"
      >
        <Icon icon={Loading03Icon} className="size-4 animate-spin" />
        Waiting for test data. Click Send test data in Google Ads.
      </p>
    );
  }

  return (
    <div role="status" className="flex flex-wrap items-center gap-2">
      <p className="text-sm text-muted-foreground">
        {state === "timed-out"
          ? "No test data yet. Check the URL and key in Google Ads, send test data, then check again."
          : "Nothing received yet."}
      </p>
      <Button size="sm" variant="outline" onClick={onCheckAgain}>
        Check again
      </Button>
    </div>
  );
}
