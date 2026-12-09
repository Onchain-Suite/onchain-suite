import Link from "next/link";

import { CopyButton } from "@/components/common/copy-button";
import { Button } from "@/components/ui/button";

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
 * the ingest URL, the header to send and where they go in the other tool.
 */
export interface PushSourcePanelProps {
  ingest: PushIngest;
}

export function PushSourcePanel({ ingest }: PushSourcePanelProps) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{ingest.where}</p>
      <CopyRow label="URL" value={`${API_BASE_URL}${ingest.path}`} />
      <CopyRow label="Header" value={AUTH_HEADER} />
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
