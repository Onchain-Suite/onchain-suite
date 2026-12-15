"use client";

import { ConnectDialogShell } from "../connect/connect-dialog-shell";
import { MigrateBody } from "./migrate-body";
import { connectorFor } from "@/integrations/data/connectors";
import type { Migration } from "@/integrations/types/sources";
import {
  migrateSentence,
  migrateTitle,
} from "@/integrations/utils/connect-copy";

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
        <MigrateBody
          migration={migration}
          oauthError={oauthError}
          openSetup={openSetup}
        />
      ) : null}
    </ConnectDialogShell>
  );
}
