"use client";

import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { hugeicon } from "@/components/common";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Skeleton } from "@/components/ui/skeleton";

import { ConnectorPanel } from "../connect/connector-panel";
import { SheetsGooglePicker } from "./sheets-google-picker";
import { SheetsShareNotice } from "./sheets-share-notice";
import { SourceActions } from "./source-actions";
import { connectionsQueries } from "@/integrations/connections.queries";
import { useConnection } from "@/integrations/hooks/use-connections";
import type { SheetsPicker } from "@/integrations/hooks/use-sheets-picker";
import type { ConnectorDef } from "@/integrations/types/connectors";

const ChevronDownIcon = hugeicon(ArrowDown01Icon, "ChevronDownIcon");

export interface GoogleSheetsSourceProps {
  def: ConnectorDef;
  picker: SheetsPicker;
}

/**
 * Connect Google Sheets. Where the server offers Google sign-in, choosing the
 * sheet in Google's picker leads and sharing with our account folds away
 * below it. Where it does not (or the route 404s), the share-with-our-account
 * flow is the whole dialog, as before.
 */
export function GoogleSheetsSource({ def, picker }: GoogleSheetsSourceProps) {
  const { organizationId, canManage, connection, isLoading } = useConnection(
    def.id
  );
  const oauth = useQuery({
    ...connectionsQueries.sheetsOauth(organizationId),
    enabled: canManage && Boolean(organizationId),
  });

  const panel = (
    <ConnectorPanel def={def}>
      {() => <SourceActions def={def} />}
    </ConnectorPanel>
  );

  if (isLoading || oauth.isLoading) {
    return <Skeleton className="h-28 w-full rounded-xl" />;
  }

  if (!oauth.data?.available) {
    return (
      <>
        <SheetsShareNotice />
        {panel}
      </>
    );
  }

  return (
    <>
      <SheetsGooglePicker
        status={oauth.data}
        picker={picker}
        hasSheet={Boolean(connection)}
      />
      {connection ? panel : null}
      <ShareInstead>
        <SheetsShareNotice />
        {connection ? null : panel}
      </ShareInstead>
    </>
  );
}

function ShareInstead({ children }: { children: ReactNode }) {
  return (
    <Collapsible className="flex flex-col gap-3">
      <CollapsibleTrigger className="group inline-flex items-center gap-1 self-start text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
        Or share the sheet with our account
        <ChevronDownIcon
          aria-hidden="true"
          className="size-3.5 transition-transform group-data-[state=open]:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="flex flex-col gap-3">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}
