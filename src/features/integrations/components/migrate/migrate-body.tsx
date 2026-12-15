"use client";

import { Alert02Icon, InformationCircleIcon } from "@hugeicons/core-free-icons";
import Link from "next/link";

import { Icon } from "@/components/common";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";

import { ConnectorPanel } from "../connect/connector-panel";
import { MigrateConnectForm } from "./migrate-connect-form";
import { MigrateConnected } from "./migrate-connected";
import { connectorFor } from "@/integrations/data/connectors";
import { MIGRATION_CONSENT } from "@/integrations/data/migrations";
import { bringOverFor } from "@/integrations/data/recipes/bring-over";
import type { Migration } from "@/integrations/types/sources";

/** What stays behind and the consent line: fine print, not a warning. */
function MigrateNote({ leaves }: { leaves?: string }) {
  return (
    <p className="flex items-start gap-2 text-xs text-muted-foreground">
      <Icon
        icon={InformationCircleIcon}
        aria-hidden="true"
        className="mt-px size-3.5 shrink-0"
      />
      <span>
        {leaves ? `${leaves}. ` : ""}
        {MIGRATION_CONSENT}
      </span>
    </p>
  );
}

export interface MigrateBodyProps {
  migration: Migration;
  oauthError?: string | null;
  openSetup?: boolean;
}

/**
 * One migration's content: what comes across and what does not, then
 * connect and run, or the CSV route for a tool with no importer. The Migrate
 * dialog and the Zoho CRM card in Sources both show it.
 */
export function MigrateBody({
  migration,
  oauthError = null,
  openSetup = false,
}: MigrateBodyProps) {
  const def = connectorFor(migration.id);
  const isFile = migration.category === "file";
  const spec = def ? bringOverFor(def.id) : null;
  const note = <MigrateNote leaves={migration.leaves} />;

  return (
    <>
      {/* With a "Migrate from" picker, the picker is what comes across;
          without one, say it. */}
      {spec ? null : (
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">
            What comes across.
          </span>{" "}
          {migration.brings}.
        </p>
      )}

      {def && oauthError ? (
        <Alert variant="destructive">
          <Icon icon={Alert02Icon} />
          <AlertTitle>{def.label} wasn&apos;t connected</AlertTitle>
          <AlertDescription>{oauthError}</AlertDescription>
        </Alert>
      ) : null}

      {def ? (
        <ConnectorPanel
          def={def}
          renderForm={(props) => (
            <MigrateConnectForm name={migration.name} note={note} {...props} />
          )}
        >
          {() => <MigrateConnected def={def} openSetup={openSetup} />}
        </ConnectorPanel>
      ) : (
        <div className="space-y-3">
          {note}
          <p className="text-sm text-muted-foreground">
            {isFile
              ? "Upload the file, match its columns to contact attributes, and preview the totals before anything imports."
              : (migration.fileExport?.guide ??
                `There's no direct importer for ${migration.name} yet. Export your contacts from it as a CSV and import that: a wallet or email column, one row per contact.`)}
          </p>
          <Button asChild size="sm" className="self-start">
            <Link href="/audience/import-export">
              {migration.fileExport?.action ?? "Import a CSV"}
            </Link>
          </Button>
        </div>
      )}
    </>
  );
}
