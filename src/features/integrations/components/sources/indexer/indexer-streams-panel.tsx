"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { PushSourcePanel } from "../push-source-panel";
import { IndexerEndpointActions } from "./indexer-endpoint-actions";
import { IndexerEndpointDetails } from "./indexer-endpoint-details";
import { IndexerHeaderRoute } from "./indexer-header-route";
import { IndexerProviderPicker } from "./indexer-provider-picker";
import { IndexerSigningSecret } from "./indexer-signing-secret";
import type { IndexerProvider } from "@/integrations/contracts";
import type { PushIngest } from "@/integrations/data/push-sources";
import { useIndexerEndpoints } from "@/integrations/hooks/use-indexer-endpoints";
import {
  INDEXER_PROVIDER_COPY,
  initialIndexerProvider,
} from "@/integrations/utils/indexer-streams";

export interface IndexerStreamsPanelProps {
  /** The header-based instructions, for a server without workspace URLs. */
  fallback: PushIngest;
}

/**
 * Connect an indexer stream: pick the provider, create its webhook URL (an
 * explicit click, never on open) and paste it in. The URL carries its own
 * secret, so Alchemy and Moralis, which cannot send headers, work too. Where
 * the server has no workspace URLs yet (a 404), or the read fails, this is
 * the header-based panel it always was.
 */
export function IndexerStreamsPanel({ fallback }: IndexerStreamsPanelProps) {
  const { endpoints, isLoading, error, create, saveSecret, rotate, remove } =
    useIndexerEndpoints({ poll: true });
  const [picked, setPicked] = useState<IndexerProvider | null>(null);
  const ready = useMemo(
    () => new Set((endpoints ?? []).map((e) => e.provider)),
    [endpoints]
  );

  if (isLoading) return <Skeleton className="h-40 w-full rounded-xl" />;
  if (!endpoints || error) return <PushSourcePanel ingest={fallback} />;

  const provider = picked ?? initialIndexerProvider(endpoints);
  const endpoint = endpoints.find((e) => e.provider === provider) ?? null;
  const copy = INDEXER_PROVIDER_COPY[provider];

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Create a webhook URL for your provider and paste it in. The URL holds
        its own secret, so no extra headers are needed.
      </p>

      <IndexerProviderPicker
        value={provider}
        onChange={(next) => {
          setPicked(next);
          create.reset();
          saveSecret.reset();
        }}
        ready={ready}
      />

      {endpoint ? (
        <IndexerEndpointDetails
          endpoint={endpoint}
          secret={
            endpoint.signatureSupported ? (
              <IndexerSigningSecret
                key={endpoint.provider}
                endpoint={endpoint}
                save={saveSecret}
              />
            ) : null
          }
          actions={
            <IndexerEndpointActions
              provider={provider}
              pending={rotate.isPending || remove.isPending}
              onRotate={(cb) => rotate.mutate(provider, cb)}
              onRemove={(cb) => remove.mutate(provider, cb)}
            />
          }
        />
      ) : (
        <div className="flex flex-col items-start gap-1.5">
          <Button
            size="sm"
            disabled={create.isPending}
            onClick={() => create.mutate(provider)}
          >
            {create.isPending ? "Creating…" : "Create webhook URL"}
          </Button>
          {create.isError ? (
            <p className="text-xs text-destructive" role="alert">
              {create.error.message}
            </p>
          ) : null}
        </div>
      )}

      {copy.sendsHeaders ? <IndexerHeaderRoute provider={provider} /> : null}
    </div>
  );
}
