"use client";

import { Alert02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";

import type { ConnectionSummary } from "@/integrations/contracts";
import type { ConnectorDef } from "@/integrations/types/connectors";
import {
  connectionLabel,
  connectionNote,
} from "@/integrations/utils/connections";

const dateFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

const verifiedOn = (iso: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : dateFmt.format(d);
};

export interface ConnectionStatusProps {
  def: ConnectorDef;
  connection: ConnectionSummary;
  connected: boolean;
  onReplace: () => void;
  onDisconnect: () => void;
}

/**
 * Who the credential connects as and when it was last checked, with Replace and
 * Disconnect beside it. A credential the vendor refused shows why instead.
 */
export function ConnectionStatus({
  def,
  connection,
  connected,
  onReplace,
  onDisconnect,
}: ConnectionStatusProps) {
  if (!connected) {
    return (
      <Alert variant="warning">
        <Icon icon={Alert02Icon} />
        <AlertTitle>{def.label} didn&apos;t accept this credential</AlertTitle>
        <AlertDescription>
          {connection.lastError ?? "It was saved, but the check failed."}
        </AlertDescription>
        <AlertAction>
          <Button size="sm" variant="outline" onClick={onReplace}>
            Try again
          </Button>
          <Button size="sm" variant="ghost" onClick={onDisconnect}>
            Disconnect
          </Button>
        </AlertAction>
      </Alert>
    );
  }

  const label = connectionLabel(connection);
  const verified = verifiedOn(connection.verifiedAt);
  const note = connectionNote(connection);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium text-foreground">
            {label ?? def.label}
          </span>
          <Badge variant="success-light" radius="full">
            Connected
          </Badge>
        </div>
        {verified ? (
          <span className="text-xs text-muted-foreground">
            Credential verified {verified}
          </span>
        ) : null}
        {note ? (
          <span className="text-xs text-muted-foreground">{note}</span>
        ) : null}
      </div>
      <div className="flex items-center gap-1">
        <Button size="sm" variant="outline" onClick={onReplace}>
          Replace credential
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="text-muted-foreground"
          onClick={onDisconnect}
        >
          Disconnect
        </Button>
      </div>
    </div>
  );
}
