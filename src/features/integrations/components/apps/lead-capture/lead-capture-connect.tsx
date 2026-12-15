"use client";

import {
  ArrowUpRight03Icon,
  InformationCircleIcon,
} from "@hugeicons/core-free-icons";
import { type MouseEvent, type ReactNode, useEffect, useState } from "react";

import { Icon } from "@/components/common";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { useOauthAvailability } from "@/integrations/hooks/use-oauth-status";
import { oauthService } from "@/integrations/oauth.service";
import { APPS_RETURN_TO } from "@/integrations/utils/oauth-return";

export interface LeadCaptureConnectProps {
  /** The backend connector id (`meta_lead_ads`, `calendly`). */
  connector: string;
  /** The app, as the card names it. */
  name: string;
  /** Who the person signs in with: "Facebook", "Calendly". */
  signInWith: string;
  orgId: string | null;
  /** The settings status says this deployment has the app's keys. False
   *  means not configured, the same as the OAuth status saying so. */
  configured: boolean;
  /** "Reconnect" rather than a first connect. */
  reconnect?: boolean;
  /** A short note above the button (Meta's app review). */
  note?: ReactNode;
}

/**
 * The hand-off to a lead capture app's consent screen: a full-page
 * navigation to authorize, coming back to Sources. When this deployment has
 * no app for it there is no button to a dead end: it says so plainly.
 * Callers gate on OWNER/ADMIN (the settings reads are theirs only).
 */
export function LeadCaptureConnect({
  connector,
  name,
  signInWith,
  orgId,
  configured,
  reconnect = false,
  note,
}: LeadCaptureConnectProps) {
  const { isLoading, availability } = useOauthAvailability(orgId, connector);
  const [pending, setPending] = useState(false);

  // Back from the provider with the browser's back button: the page can be
  // restored from the back/forward cache with the button still pending.
  useEffect(() => {
    const reset = (e: PageTransitionEvent) => {
      if (e.persisted) setPending(false);
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  if (isLoading) {
    return (
      <div
        role="status"
        aria-label={`Checking whether ${name} can connect`}
        className="flex flex-col gap-2"
      >
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-8 w-48" />
      </div>
    );
  }

  if (!configured || availability === "unavailable") {
    return (
      <Alert variant="info">
        <Icon icon={InformationCircleIcon} />
        <AlertTitle>Not configured on this deployment</AlertTitle>
        <AlertDescription>
          {name} needs its app keys set on this server before anyone can connect
          it. Nothing to do here for now.
        </AlertDescription>
      </Alert>
    );
  }

  const href = oauthService.authorizeUrl(connector, orgId ?? undefined, {
    returnTo: APPS_RETURN_TO,
  });
  // The first click starts the navigation; any further click while the
  // provider loads does nothing.
  const start = (e: MouseEvent<HTMLAnchorElement>) => {
    if (pending) e.preventDefault();
    else setPending(true);
  };

  return (
    <div className="flex flex-col gap-3">
      {note ? (
        <div className="text-sm text-muted-foreground">{note}</div>
      ) : null}
      <Button asChild size="sm" className="self-start">
        <a
          href={href}
          onClick={start}
          aria-disabled={pending || undefined}
          className="aria-disabled:pointer-events-none aria-disabled:opacity-60"
        >
          <Icon icon={ArrowUpRight03Icon} className="mr-1.5 size-4" />
          {pending
            ? `Opening ${signInWith}…`
            : `${reconnect ? "Reconnect" : "Continue"} with ${signInWith}`}
        </a>
      </Button>
      <p className="text-xs text-muted-foreground">
        You&apos;ll sign in at {signInWith}, approve access, and come back here.
      </p>
    </div>
  );
}
