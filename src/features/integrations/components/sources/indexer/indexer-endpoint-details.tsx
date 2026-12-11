"use client";

import type { ReactNode } from "react";

import { CopyButton } from "@/components/common/copy-button";

import type { IndexerStreamEndpoint } from "@/integrations/contracts";
import {
  INDEXER_PROVIDER_COPY,
  indexerDeliveryStatus,
} from "@/integrations/utils/indexer-streams";

export interface IndexerEndpointDetailsProps {
  endpoint: IndexerStreamEndpoint;
  /** The signing-secret field, when the provider signs deliveries. */
  secret: ReactNode;
  actions: ReactNode;
}

/** A provider's URL: where it goes, copy it, and whether anything arrived. */
export function IndexerEndpointDetails({
  endpoint,
  secret,
  actions,
}: IndexerEndpointDetailsProps) {
  const { label, where } = INDEXER_PROVIDER_COPY[endpoint.provider];
  return (
    <section
      aria-label={`${label} webhook URL`}
      className="flex flex-col gap-3 rounded-lg border border-border p-3"
    >
      <div className="flex flex-col gap-1.5">
        <p className="text-sm text-foreground">{where}</p>
        <div className="flex items-center gap-1.5">
          <code className="min-w-0 flex-1 truncate rounded bg-muted px-2 py-1 text-xs text-foreground">
            {endpoint.url}
          </code>
          <CopyButton
            value={endpoint.url}
            label={`Copy ${label} webhook URL`}
          />
        </div>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {indexerDeliveryStatus(endpoint)}
        </p>
      </div>
      {secret}
      {actions}
    </section>
  );
}
