"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";

import { Icon } from "@/components/common";
import { Alert, AlertDescription } from "@/components/reui/alert";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { ApiBoard } from "./api/api-board";
import { ApiReference } from "./api-reference";
import { CreateKeyDialog } from "./create-key-dialog";
import { RevokeKeyDialog } from "./revoke-key-dialog";
import { RollKeyDialog } from "./roll-key-dialog";
import type { DeveloperKey } from "@/integrations/contracts";
import { API_ENDPOINTS } from "@/integrations/data/api-reference";
import { developerQueries } from "@/integrations/developer.queries";
import { DeveloperApiError } from "@/integrations/developer.service";

/**
 * The API tab (2.7) as a board: keys, the API they call, and what each can
 * reach, with the endpoint reference below it. Picking a group on the board
 * opens its first endpoint in the reference.
 */
export function ApiTab() {
  const { organizationId } = useAccountOrg();
  const [creating, setCreating] = useState(false);
  const [rolling, setRolling] = useState<DeveloperKey | null>(null);
  const [revoking, setRevoking] = useState<DeveloperKey | null>(null);
  const [group, setGroup] = useState<string | null>(null);
  const referenceRef = useRef<HTMLDivElement>(null);

  const keysQuery = useQuery({
    ...developerQueries.keys(organizationId),
    enabled: Boolean(organizationId),
  });
  const forbidden =
    keysQuery.error instanceof DeveloperApiError &&
    keysQuery.error.status === 403;
  // A revoked key is dead: it leaves the board instead of sitting there
  // struck through. Row state follows `status`, never `revokedAt` being set.
  const keys = useMemo(
    () => (keysQuery.data ?? []).filter((k) => k.status !== "revoked"),
    [keysQuery.data]
  );
  const firstInGroup = group
    ? API_ENDPOINTS.find((e) => e.group === group)?.id
    : undefined;

  const selectGroup = (g: string) => {
    setGroup(g);
    requestAnimationFrame(() =>
      referenceRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      })
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 md:overflow-y-auto">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            API
          </h2>
          <p className="text-sm text-muted-foreground">
            Identify wallets, send events, read contacts and send messages from
            your own server. Included on every plan.
          </p>
        </div>
        <Button
          size="sm"
          disabled={forbidden}
          onClick={() => setCreating(true)}
        >
          <Icon icon={PlusSignIcon} className="size-4" />
          Create key
        </Button>
      </header>

      {keysQuery.isPending ? (
        <Frame spacing="sm" aria-hidden="true">
          <FramePanel className="grid gap-6 md:grid-cols-3">
            <Skeleton className="h-44 rounded-lg" />
            <Skeleton className="h-56 rounded-lg" />
            <Skeleton className="h-72 rounded-lg" />
          </FramePanel>
        </Frame>
      ) : keysQuery.isError ? (
        <Alert variant={forbidden ? "default" : "destructive"}>
          <AlertDescription className="flex flex-wrap items-center gap-3">
            {forbidden ? (
              "Only workspace owners and admins can manage API keys."
            ) : (
              <>
                Couldn&apos;t load keys.
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => keysQuery.refetch()}
                >
                  Retry
                </Button>
              </>
            )}
          </AlertDescription>
        </Alert>
      ) : (
        <ApiBoard
          keys={keys}
          readAt={keysQuery.dataUpdatedAt}
          canCreate={!forbidden}
          selectedGroup={group}
          onCreate={() => setCreating(true)}
          onRoll={setRolling}
          onRevoke={setRevoking}
          onSelectGroup={selectGroup}
        />
      )}

      <div ref={referenceRef} className="flex flex-col gap-2 scroll-mt-4">
        <h3 className="text-sm font-semibold tracking-tight text-foreground">
          Reference
        </h3>
        <ApiReference key={firstInGroup ?? "all"} initialId={firstInGroup} />
      </div>

      <CreateKeyDialog open={creating} onOpenChange={setCreating} />
      <RollKeyDialog
        keyRow={rolling}
        onOpenChange={(open) => {
          if (!open) setRolling(null);
        }}
      />
      <RevokeKeyDialog
        keyRow={revoking}
        onOpenChange={(open) => {
          if (!open) setRevoking(null);
        }}
      />
    </div>
  );
}
