"use client";

import { ArrowDown01Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { CopyButton } from "@/components/common/copy-button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

import type { IndexerProvider } from "@/integrations/contracts";
import { API_BASE_URL, AUTH_HEADER } from "@/integrations/data/api-reference";
import { INDEXER_PROVIDER_COPY } from "@/integrations/utils/indexer-streams";

const ChevronDownIcon = hugeicon(ArrowDown01Icon, "ChevronDownIcon");

/**
 * QuickNode and Goldsky can send an Authorization header, so the older
 * sk_ key route still works for them. Collapsed: the workspace URL is the
 * path we lead with.
 */
export function IndexerHeaderRoute({
  provider,
}: {
  provider: IndexerProvider;
}) {
  const { label } = INDEXER_PROVIDER_COPY[provider];
  const url = `${API_BASE_URL}/integrations/indexer/${provider}/events`;
  return (
    <Collapsible className="flex flex-col gap-2">
      <CollapsibleTrigger className="group inline-flex items-center gap-1 self-start text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
        Already sending with a secret key header?
        <ChevronDownIcon
          aria-hidden="true"
          className="size-3.5 transition-transform group-data-[state=open]:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="flex flex-col gap-1.5 text-xs text-muted-foreground">
        <p>
          That still works for {label}: post to this URL with the header below.
        </p>
        {[
          { value: url, label: "Copy header route URL" },
          { value: AUTH_HEADER, label: "Copy header" },
        ].map((row) => (
          <div key={row.label} className="flex items-center gap-1.5">
            <code className="min-w-0 flex-1 truncate rounded bg-muted px-2 py-1 text-xs text-foreground">
              {row.value}
            </code>
            <CopyButton value={row.value} label={row.label} />
          </div>
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
}
