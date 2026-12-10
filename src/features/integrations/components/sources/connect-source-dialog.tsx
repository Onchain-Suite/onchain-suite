"use client";

import {
  CheckmarkCircle02Icon,
  PlusSignIcon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";
import { useState } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { ConnectorPanel } from "../connect/connector-panel";
import { EventsApiPanel } from "./events-api-panel";
import { LiveUpdates } from "./live-updates";
import { PushSourcePanel } from "./push-source-panel";
import { SdkCapturePanel } from "./sdk-capture-panel";
import { SheetsShareNotice } from "./sheets-share-notice";
import { SourceActions } from "./source-actions";
import { FreshBadge, SourceMark } from "./source-visuals";
import { connectorFor } from "@/integrations/data/connectors";
import { identityWebhookFor } from "@/integrations/data/identity-webhooks";
import { pushIngestFor } from "@/integrations/data/push-sources";
import { sdkCaptureFor } from "@/integrations/data/sdk-capture";
import { FRESHNESS } from "@/integrations/data/sources";
import { requestSource } from "@/integrations/hooks/use-requested-sources";
import type { DataSource } from "@/integrations/types/sources";
import { SOURCE_PAGE } from "@/integrations/utils/sources";

const CheckCircleIcon = hugeicon(CheckmarkCircle02Icon, "CheckCircleIcon");
const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");

/** The SDK source is the events API itself rather than a connector. */
const EVENTS_API_SOURCES = new Set(["sdk"]);

export interface ConnectSourceDialogProps {
  source: DataSource | null;
  onOpenChange: (open: boolean) => void;
}

/**
 * Connect a source. Where the backend has a connector, this is the real
 * credential form with live verification, then the source's sync controls.
 * Where it does not, it says so and hands over the setup doc, rather than
 * pretending to connect.
 */
export function ConnectSourceDialog({
  source,
  onOpenChange,
}: ConnectSourceDialogProps) {
  const push = source ? pushIngestFor(source.id) : null;
  // Heard from only through our SDK: setup steps, not a form.
  const sdk = source ? sdkCaptureFor(source.id) : null;
  // A source that pushes to us has nothing to save: show its URL, not a form.
  const def = source && !push && !sdk ? connectorFor(source.id) : null;
  const webhook = def ? identityWebhookFor(def.id) : null;

  return (
    <Dialog open={Boolean(source)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] gap-5 overflow-y-auto sm:max-w-xl">
        {source ? (
          <>
            <DialogHeader className="flex-row items-start gap-3 text-left">
              <SourceMark source={source} />
              <div className="flex min-w-0 flex-col gap-0.5">
                <DialogTitle>
                  {sdk ? "Set up" : "Connect"} {source.name}
                </DialogTitle>
                <DialogDescription>
                  {source.configure ?? source.about ?? source.gives}
                </DialogDescription>
              </div>
            </DialogHeader>

            <div className="flex items-start gap-2">
              <FreshBadge freshness={source.freshness} />
              <p className="text-xs text-muted-foreground">
                {FRESHNESS[source.freshness].can}
              </p>
            </div>

            {SOURCE_PAGE[source.id] ? (
              <Button asChild size="sm" className="self-start">
                <Link href={SOURCE_PAGE[source.id]}>Import a file</Link>
              </Button>
            ) : push ? (
              <PushSourcePanel ingest={push} />
            ) : sdk ? (
              <SdkCapturePanel source={source} guide={sdk} />
            ) : def ? (
              <>
                {def.id === "googlesheets" ? <SheetsShareNotice /> : null}
                <ConnectorPanel
                  def={def}
                  extra={
                    webhook ? <LiveUpdates def={def} vendor={webhook} /> : null
                  }
                >
                  {() => <SourceActions def={def} />}
                </ConnectorPanel>
              </>
            ) : EVENTS_API_SOURCES.has(source.id) ? (
              <EventsApiPanel />
            ) : (
              <NotBuilt source={source} />
            )}
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function NotBuilt({ source }: { source: DataSource }) {
  const [asked, setAsked] = useState(false);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        The {source.name} connector isn&apos;t built yet, so there&apos;s
        nothing to connect here today. Tell us you need it and it moves up the
        list.
      </p>
      {asked ? (
        <p className="inline-flex items-center gap-1.5 text-sm text-success">
          <CheckCircleIcon aria-hidden="true" className="size-4" />
          Noted in this browser. To have it counted, tell us at
          support@onchainsuite.com.
        </p>
      ) : (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            requestSource(source.name);
            setAsked(true);
          }}
        >
          <PlusIcon aria-hidden="true" className="mr-1.5 size-4" />
          Ask for {source.name}
        </Button>
      )}
    </div>
  );
}
