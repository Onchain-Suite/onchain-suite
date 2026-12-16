"use client";

import { useState } from "react";

import { CopyButton } from "@/components/common/copy-button";
import { Button } from "@/components/ui/button";

import type { LeadAdsEndpoint } from "@/integrations/contracts";
import { maskKey } from "@/integrations/utils/lead-ads";

export interface LeadAdsCredentialsProps {
  /** Any webhook source's URL and key (Google Lead Ads, WordPress). */
  endpoint: Pick<LeadAdsEndpoint, "url" | "key">;
}

/** The webhook URL and key to paste into Google Ads (or a WordPress form
 *  plugin). The key stays masked
 *  until asked for; copying it never needs it shown. */
export function LeadAdsCredentials({ endpoint }: LeadAdsCredentialsProps) {
  const [revealed, setRevealed] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <div className="space-y-1">
        <div className="text-xs text-muted-foreground">Webhook URL</div>
        <div className="flex items-center gap-1.5">
          <code className="min-w-0 flex-1 truncate rounded bg-muted px-2 py-1 text-xs text-foreground">
            {endpoint.url}
          </code>
          <CopyButton value={endpoint.url} label="Copy webhook URL" />
        </div>
      </div>
      <div className="space-y-1">
        <div className="text-xs text-muted-foreground">Key</div>
        <div className="flex items-center gap-1.5">
          <code
            aria-label={revealed ? "Key" : "Key, hidden"}
            className="min-w-0 flex-1 truncate rounded bg-muted px-2 py-1 font-mono text-xs text-foreground"
          >
            {revealed ? endpoint.key : maskKey(endpoint.key)}
          </code>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 px-2 text-xs"
            onClick={() => setRevealed((v) => !v)}
          >
            {revealed ? "Hide" : "Reveal"}
          </Button>
          <CopyButton value={endpoint.key} label="Copy key" />
        </div>
      </div>
    </div>
  );
}
