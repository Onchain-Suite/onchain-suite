import Link from "next/link";

import { CopyButton } from "@/components/common/copy-button";
import { Button } from "@/components/ui/button";

import { PushSourceDeliveries } from "./push-source-deliveries";
import { API_BASE_URL, AUTH_HEADER } from "@/integrations/data/api-reference";
import type { PushIngest } from "@/integrations/data/push-sources";

interface CopyRowProps {
  label: string;
  value: string;
}

function CopyRow({ label, value }: CopyRowProps) {
  return (
    <div className="space-y-1">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="flex items-center gap-1.5">
        <code className="min-w-0 flex-1 truncate rounded bg-muted px-2 py-1 text-xs text-foreground">
          {value}
        </code>
        <CopyButton value={value} label={`Copy ${label.toLowerCase()}`} />
      </div>
    </div>
  );
}

/**
 * A source that pushes to us: there is nothing to save here, so this shows
 * the ingest URL, the header to send and where they go in the other tool,
 * then what the source last sent once the server reports it.
 */
export interface PushSourcePanelProps {
  ingest: PushIngest;
  /** The catalog source, for its delivery status. Omit to show none. */
  sourceId?: string;
}

export function PushSourcePanel({ ingest, sourceId }: PushSourcePanelProps) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{ingest.where}</p>
      <CopyRow label="URL" value={`${API_BASE_URL}${ingest.path}`} />
      <CopyRow label="Header" value={AUTH_HEADER} />
      {ingest.example ? (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-xs text-muted-foreground">Example body</span>
            <CopyButton value={ingest.example} label="Copy example body" />
          </div>
          <pre className="max-h-56 overflow-auto rounded bg-muted px-2 py-1.5 text-xs text-foreground">
            {ingest.example}
          </pre>
        </div>
      ) : null}
      {ingest.bodyNote ? (
        <p className="text-xs text-muted-foreground">{ingest.bodyNote}</p>
      ) : null}
      {sourceId ? <PushSourceDeliveries sourceId={sourceId} /> : null}
      <p className="text-xs text-muted-foreground">
        Use a secret key with write access. A test key is accepted and stores
        nothing, so you can check the setup first.
      </p>
      <Button asChild size="sm" variant="outline">
        <Link href="/integrations?tab=api">Get a secret key</Link>
      </Button>
    </div>
  );
}
