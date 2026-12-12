"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/reui/alert";
import { Frame, FramePanel } from "@/components/reui/frame";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";

import { ConnectionForm, type ConnectionFormProps } from "./connection-form";
import { ConnectionStatus } from "./connection-status";
import type { ConnectionSummary } from "@/integrations/contracts";
import {
  useConnection,
  useConnectionMutations,
} from "@/integrations/hooks/use-connections";
import type { ConnectorDef } from "@/integrations/types/connectors";
import { connectionState } from "@/integrations/utils/connections";

export interface ConnectorPanelProps {
  def: ConnectorDef;
  children?: (conn: ConnectionSummary) => ReactNode;
  /** More panels once connected, below the actions. Each renders its own
   *  FramePanel, or nothing. */
  extra?: ReactNode;
  /** A connector-specific form in place of the generic one (GA4's workspace
   *  account steps). Gets the same props the generic form would. */
  renderForm?: (props: ConnectionFormProps) => ReactNode;
}

/**
 * The whole connect lifecycle for one connector: role gate, the form, the
 * verified or rejected state, replace and disconnect. What a connected
 * connector can then do (sync, migrate, opt-in) comes in as `children`.
 */
export function ConnectorPanel({
  def,
  children,
  extra,
  renderForm,
}: ConnectorPanelProps) {
  const { connection, canManage, isLoading, error, organizationId } =
    useConnection(def.id);
  const { remove } = useConnectionMutations();
  const [replacing, setReplacing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  if (isLoading) return <Skeleton className="h-28 w-full rounded-xl" />;

  if (!canManage) {
    return (
      <Alert>
        <AlertDescription>
          {def.connect === "oauth"
            ? `Ask a workspace owner or admin to connect ${def.label}.`
            : `Only a workspace owner or admin can connect ${def.label}.`}
        </AlertDescription>
      </Alert>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    );
  }

  const state = connectionState(connection);

  if (!connection || replacing) {
    const formProps: ConnectionFormProps = {
      def,
      orgId: organizationId,
      onCancel: replacing ? () => setReplacing(false) : undefined,
      onSaved: (conn) => {
        setReplacing(false);
        if (conn.verified) toast.success(`${def.label} connected`);
      },
    };
    return renderForm ? (
      renderForm(formProps)
    ) : (
      <ConnectionForm {...formProps} />
    );
  }

  return (
    <Frame spacing="sm" stacked>
      <FramePanel>
        <ConnectionStatus
          def={def}
          connection={connection}
          connected={state === "connected"}
          onReplace={() => setReplacing(true)}
          onDisconnect={() => setConfirming(true)}
        />
      </FramePanel>
      {state === "connected" && children ? (
        <FramePanel>{children(connection)}</FramePanel>
      ) : null}
      {state === "connected" ? extra : null}

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect {def.label}?</AlertDialogTitle>
            <AlertDialogDescription>
              The stored credential is deleted. Contacts already brought in
              stay; nothing new arrives or sends through {def.label} until you
              connect again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                remove.mutate(def.id, {
                  onSuccess: () => toast.success(`${def.label} disconnected`),
                  onError: (e) => toast.error(e.message),
                })
              }
            >
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Frame>
  );
}
