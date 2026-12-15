"use client";

import { Alert02Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";

import { hugeicon, Icon } from "@/components/common";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";

import { ConnectDialogShell } from "../connect/connect-dialog-shell";
import { ConnectorPanel } from "../connect/connector-panel";
import { MigrateConnectForm } from "./migrate-connect-form";
import { MigrateConnected } from "./migrate-connected";
import { connectorFor } from "@/integrations/data/connectors";
import { MIGRATION_CONSENT } from "@/integrations/data/migrations";
import type { Migration } from "@/integrations/types/sources";
import {
  migrateSentence,
  migrateTitle,
} from "@/integrations/utils/connect-copy";

const ExclamationTriangleIcon = hugeicon(
  Alert02Icon,
  "ExclamationTriangleIcon"
);

export interface MigrateDialogProps {
  migration: Migration | null;
  /** Why the last OAuth sign-in for this tool failed, shown above the
   *  connect button. Cleared when the dialog closes. */
  oauthError?: string | null;
  /** Opened from a `?connect=` link: a connected tool starts on its setup
   *  wizard, even when its settings are already saved. */
  openSetup?: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Migrating from one tool: what comes across and what does not, then connect
 * and run. Tools with no importer yet get the CSV route, said plainly.
 */
export function MigrateDialog({
  migration,
  oauthError = null,
  openSetup = false,
  onOpenChange,
}: MigrateDialogProps) {
  const def = migration ? connectorFor(migration.id) : null;
  const isFile = migration?.category === "file";

  return (
    <ConnectDialogShell
      brand={migration}
      onOpenChange={onOpenChange}
      title={migration ? migrateTitle(migration, Boolean(def)) : ""}
      description={
        migration && def ? migrateSentence(migration.name, def) : undefined
      }
    >
      {migration ? (
        <>
          <div className="space-y-3 text-sm">
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">
                What comes across.
              </span>{" "}
              {migration.brings}.
            </p>
            {migration.leaves ? (
              <p className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-bg p-2.5 text-warning">
                <ExclamationTriangleIcon
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
                <span>{migration.leaves}.</span>
              </p>
            ) : null}
            <p className="text-muted-foreground">{MIGRATION_CONSENT}</p>
          </div>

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
                <MigrateConnectForm name={migration.name} {...props} />
              )}
            >
              {() => <MigrateConnected def={def} openSetup={openSetup} />}
            </ConnectorPanel>
          ) : (
            <div className="space-y-3">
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
      ) : null}
    </ConnectDialogShell>
  );
}
