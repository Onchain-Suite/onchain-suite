"use client";

import {
  ArrowUpRight03Icon,
  InformationCircleIcon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { useEffect, useId, useState } from "react";

import { Icon } from "@/components/common";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

import { useMyOrgRole } from "@/hooks/client/use-my-org-role";

import { ConnectFacts } from "./connect-facts";
import { OAUTH_PROVIDER_COPY } from "@/integrations/data/oauth-providers";
import { useConnectFacts } from "@/integrations/hooks/use-connect-facts";
import { useOauthAvailability } from "@/integrations/hooks/use-oauth-status";
import { oauthService } from "@/integrations/oauth.service";
import type { ConnectorDef } from "@/integrations/types/connectors";
import { isOauthConnector } from "@/integrations/utils/oauth-status";

export interface OauthConnectPanelProps {
  /** The tool: a connector, or an app recipe (only the id and name count). */
  def: Pick<ConnectorDef, "id" | "label">;
  orgId: string | null;
  onCancel?: () => void;
  /** The guided key form, for a provider that can also connect by key
   *  (Mailchimp, Klaviyo, Kit, Attio, beehiiv). Shown in place of the hand-off
   *  whenever the server cannot confirm the provider's OAuth app. */
  keyFallback?: ReactNode;
  /** An app path to come back to after consent (`/integrations?tab=sources`, the
   *  email editor). Left out, the backend returns to the Migrate tab. */
  returnTo?: string;
  /** Runs before leaving for the provider, e.g. to save the email being
   *  edited. Resolving false stays on the page. */
  onBeforeLeave?: () => Promise<boolean>;
}

/**
 * Connecting a tool by consent (HubSpot, Salesforce, Intercom): who on their
 * side can approve it and what we read, then a full-page hand-off to the
 * provider, offered to owners and admins only. Apps (Slack, Canva, Figma)
 * pass `returnTo` so the person lands back where they started. When this
 * server has no OAuth app for the provider yet, there is no button to a dead
 * end: a provider with a key fallback offers the guided key form, another
 * migration the CSV route, and an app says it is not available yet. A server
 * too old to say keeps the button, as before, unless a key fallback exists:
 * that provider only gained OAuth with the status route, so the key form is
 * the safe answer.
 */
export function OauthConnectPanel({
  def,
  orgId,
  onCancel,
  keyFallback,
  returnTo,
  onBeforeLeave,
}: OauthConnectPanelProps) {
  const { isLoading, availability } = useOauthAvailability(orgId, def.id);
  // Authorize is OWNER/ADMIN only; anyone else would land on a JSON 403.
  const { role, loading: roleLoading } = useMyOrgRole();
  const canConnect = role === "OWNER" || role === "ADMIN";
  const [pending, setPending] = useState(false);
  const [sandbox, setSandbox] = useState(false);
  const factsMode = useConnectFacts();
  const sandboxId = useId();

  // Back from the provider with the browser's back button: the page can be
  // restored from the back/forward cache with the button still pending.
  useEffect(() => {
    const reset = (e: PageTransitionEvent) => {
      if (e.persisted) setPending(false);
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  const cancel = onCancel ? (
    <Button size="sm" variant="outline" onClick={onCancel}>
      Cancel
    </Button>
  ) : null;

  if (isLoading || roleLoading) {
    return (
      <div
        role="status"
        aria-label={`Checking whether ${def.label} can connect`}
        className="space-y-3"
      >
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-8 w-40" />
      </div>
    );
  }

  if (!canConnect) {
    return (
      <Alert>
        <AlertDescription>
          Ask a workspace owner or admin to connect {def.label}.
        </AlertDescription>
      </Alert>
    );
  }

  if (keyFallback && availability !== "available") {
    return (
      <div className="space-y-3">
        {availability === "unavailable" ? (
          <p className="text-sm text-muted-foreground">
            Signing in with {def.label} isn&apos;t switched on here yet.
          </p>
        ) : null}
        <h3 className="text-sm font-medium text-foreground">
          {availability === "unavailable"
            ? "Or connect with a key"
            : "Connect with a key"}
        </h3>
        {keyFallback}
      </div>
    );
  }

  const copy = isOauthConnector(def.id) ? OAUTH_PROVIDER_COPY[def.id] : null;

  if (availability === "unavailable" && copy && !copy.csvFallback) {
    return (
      <Alert variant="info">
        <Icon icon={InformationCircleIcon} />
        <AlertTitle>Not available yet</AlertTitle>
        <AlertDescription>
          We&apos;re still finishing the {def.label} connection on our side.
          Nothing to do here for now.
        </AlertDescription>
      </Alert>
    );
  }

  if (availability === "unavailable") {
    return (
      <div className="space-y-3">
        <Alert variant="info">
          <Icon icon={InformationCircleIcon} />
          <AlertTitle>{def.label} can&apos;t be connected yet</AlertTitle>
          <AlertDescription>
            We&apos;re still finishing the {def.label} connection on our side.
            Your contacts can come in today: export them from {def.label} as a
            CSV, with an email or wallet column, and import that.
          </AlertDescription>
        </Alert>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link href="/audience/import-export">Import a CSV</Link>
          </Button>
          {cancel}
        </div>
      </div>
    );
  }

  const href = oauthService.authorizeUrl(def.id, orgId ?? undefined, {
    sandbox: def.id === "salesforce" && sandbox,
    returnTo,
  });

  // A full-page navigation: the first click starts it, any further click
  // while the provider loads does nothing.
  const start = (e: MouseEvent<HTMLAnchorElement>) => {
    if (pending) {
      e.preventDefault();
      return;
    }
    setPending(true);
    if (!onBeforeLeave) return;
    // Save first (the email being edited), then leave; stay if it failed.
    e.preventDefault();
    onBeforeLeave().then((ok) => {
      if (ok) window.location.assign(href);
      else setPending(false);
    });
  };

  return (
    <div className="space-y-3">
      {factsMode === "full" ? (
        <p className="text-sm text-muted-foreground">
          You&apos;ll sign in at {def.label}, approve access, and come back
          here.
          {copy?.writes ? "" : ` We only read from ${def.label}, never write.`}
        </p>
      ) : null}

      {copy && factsMode === "compact" ? (
        <ConnectFacts
          facts={[{ label: "Who should connect", value: copy.who }]}
        />
      ) : null}

      {copy && factsMode === "full" ? (
        <dl className="grid gap-2 text-sm">
          <div className="space-y-0.5">
            <dt className="text-xs font-medium text-foreground">
              Who should connect
            </dt>
            <dd className="text-muted-foreground">{copy.who}</dd>
          </div>
          <div className="space-y-0.5">
            <dt className="text-xs font-medium text-foreground">
              What we read
            </dt>
            <dd className="text-muted-foreground">{copy.reads}</dd>
          </div>
          {copy.writes ? (
            <div className="space-y-0.5">
              <dt className="text-xs font-medium text-foreground">
                What we do there
              </dt>
              <dd className="text-muted-foreground">{copy.writes}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}

      {def.id === "salesforce" ? (
        <div className="flex items-center gap-2">
          <Checkbox
            id={sandboxId}
            checked={sandbox}
            disabled={pending}
            onCheckedChange={(v) => setSandbox(v === true)}
          />
          <Label htmlFor={sandboxId} className="text-sm font-normal">
            This is a sandbox org
          </Label>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm">
          <a
            href={href}
            onClick={start}
            aria-disabled={pending || undefined}
            className="aria-disabled:pointer-events-none aria-disabled:opacity-60"
          >
            <Icon icon={ArrowUpRight03Icon} className="mr-1.5 size-4" />
            {pending ? `Opening ${def.label}…` : `Connect ${def.label}`}
          </a>
        </Button>
        {cancel}
      </div>
    </div>
  );
}
