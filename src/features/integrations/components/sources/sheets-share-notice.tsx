"use client";

import { useQuery } from "@tanstack/react-query";

import { CopyButton } from "@/components/common/copy-button";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { connectionsQueries } from "@/integrations/connections.queries";

/**
 * The address a sheet must be shared with before it can be imported, read from
 * the backend (GET …/google-sheets/config). When this deployment has no
 * service account, says so instead of offering an import that cannot work.
 */
export function SheetsShareNotice() {
  const { organizationId } = useAccountOrg();
  const { data, isLoading, isError } = useQuery(
    connectionsQueries.sheetsConfig(organizationId)
  );

  if (isLoading) {
    return (
      <p className="text-sm text-muted-foreground">
        Reading which account to share with…
      </p>
    );
  }
  if (isError || !data) {
    return (
      <p className="text-sm text-muted-foreground">
        Couldn&apos;t read which account to share the sheet with. Try again in a
        moment.
      </p>
    );
  }
  if (!data.configured || !data.serviceAccountEmail) {
    return (
      <p className="text-sm text-destructive">
        Google Sheets import is not set up on this workspace&apos;s server yet.
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-muted/40 p-3">
      <p className="text-sm text-foreground">
        Share the sheet with this address as a Viewer first:
      </p>
      <div className="flex items-center gap-2">
        <code className="min-w-0 truncate font-mono text-[13px] text-foreground">
          {data.serviceAccountEmail}
        </code>
        <CopyButton
          value={data.serviceAccountEmail}
          label="Copy the service-account email"
        />
      </div>
    </div>
  );
}
