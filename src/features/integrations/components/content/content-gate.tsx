"use client";

import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";

import { NotAvailable } from "../apps/not-available";
import { OauthConnectPanel } from "../connect/oauth-connect-panel";
import { useConnection } from "@/integrations/hooks/use-connections";
import { useOauthAvailability } from "@/integrations/hooks/use-oauth-status";
import { oauthReturnPath } from "@/integrations/utils/oauth-return";

export interface ContentConnectProps {
  id: "canva" | "figma";
  name: string;
  /** Save the email before leaving for the provider. */
  onBeforeLeave?: () => Promise<boolean>;
}

/** Where the person is now, so consent brings them back to the editor. */
const here = () =>
  typeof window === "undefined"
    ? undefined
    : oauthReturnPath(window.location.pathname, window.location.search);

/** Connect Canva or Figma from inside the editor; a member is asked to find
 *  an owner or admin instead. */
export function ContentConnect({
  id,
  name,
  onBeforeLeave,
}: ContentConnectProps) {
  const { organizationId } = useConnection(id);
  return (
    <OauthConnectPanel
      def={{ id, label: name }}
      orgId={organizationId}
      returnTo={here()}
      onBeforeLeave={onBeforeLeave}
    />
  );
}

export interface ContentGateProps extends ContentConnectProps {
  children: ReactNode;
}

/**
 * What stands before the picker: "Not available yet" when this server has no
 * OAuth app for the tool, Connect when an owner or admin has not connected it
 * yet. A member cannot read connections, so the picker itself finds out
 * (a not-connected answer shows {@link ContentConnect}, which asks them to
 * find an owner or admin).
 */
export function ContentGate({ children, ...connect }: ContentGateProps) {
  const { connection, canManage, isLoading, organizationId } = useConnection(
    connect.id
  );
  const status = useOauthAvailability(organizationId, connect.id);

  if (isLoading || status.isLoading) {
    return <Skeleton className="h-48 w-full rounded-xl" />;
  }
  if (status.availability === "unavailable") {
    return <NotAvailable name={connect.name} />;
  }
  if (canManage && !connection) return <ContentConnect {...connect} />;
  return <>{children}</>;
}
