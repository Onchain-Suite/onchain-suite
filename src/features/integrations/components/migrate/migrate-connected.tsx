"use client";

import { Settings02Icon } from "@hugeicons/core-free-icons";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { MigrationRun } from "./migration-run";
import { SetupError } from "./setup/setup-error";
import { SetupSkeleton } from "./setup/setup-skeleton";
import { SetupWizard } from "./setup/setup-wizard";
import { connectionsQueries } from "@/integrations/connections.queries";
import { migrateRecipeFor } from "@/integrations/data/recipes/migrate-recipes";
import { setupLimitsFor } from "@/integrations/data/recipes/migrate-setup-limits";
import { useBringOver } from "@/integrations/hooks/use-bring-over";
import { useMigrateSetup } from "@/integrations/hooks/use-migrate-setup";
import type { ConnectorDef } from "@/integrations/types/connectors";
import { settingsSummary } from "@/integrations/utils/migrate-display";

type View = "wizard" | "editing" | "run";

/**
 * What a connected migration shows. A source with a setup recipe opens the
 * setup wizard first (choose, map, rules, schedule) until its settings are
 * saved; then the migration itself shows with "Edit import settings" beside
 * it. A server that does not say whether settings were saved falls back to
 * "a run already exists". A source with no recipe, or a server with no setup
 * routes yet (a 404), gets the one-click migration as before. A deep link
 * (`openSetup`) starts on the wizard even when settings are saved.
 */
export interface MigrateConnectedProps {
  def: ConnectorDef;
  /** Start on the setup wizard even when settings are saved (a `?connect=`
   *  deep link): "Cancel" then goes to the migration, as editing does. */
  openSetup?: boolean;
}

export function MigrateConnected({
  def,
  openSetup = false,
}: MigrateConnectedProps) {
  const supports = Boolean(migrateRecipeFor(def.id)?.supportsSetup);
  const setup = useMigrateSetup(def.id, supports);
  const { organizationId } = useAccountOrg();
  const savedKnown = typeof setup.stored?.saved === "boolean";
  // Only when the server did not say whether settings were saved. Read only,
  // no polling: the run panel below polls the same key.
  const run = useQuery({
    ...connectionsQueries.run(organizationId, def.id),
    enabled:
      supports &&
      Boolean(organizationId) &&
      Boolean(setup.stored) &&
      !savedKnown,
  });
  const [view, setView] = useState<View | null>(null);
  const bringOver = useBringOver(def.id);

  if (!supports || setup.unavailable) return <MigrationRun def={def} />;

  if (setup.isLoading || (run.isLoading && !run.isError)) {
    return <SetupSkeleton label={def.label} />;
  }

  if (setup.error || !setup.discovery) {
    return (
      <div className="space-y-4">
        <SetupError
          title={`Couldn't read ${def.label}`}
          message={setup.error ?? "The setup answer was empty."}
          onRetry={setup.retry}
        />
        <MigrationRun def={def} />
      </div>
    );
  }

  const settled = savedKnown
    ? setup.stored?.saved === true
    : Boolean(run.data && run.data.state !== "idle");
  const opening: View = settled ? (openSetup ? "editing" : "run") : "wizard";
  const current = view ?? opening;
  const mapApplies = setupLimitsFor(def.id).fieldMap;

  if (current !== "run") {
    return (
      <SetupWizard
        def={def}
        discovery={setup.discovery}
        saved={setup.stored}
        picks={
          setup.stored?.saved !== true && bringOver.chosen
            ? bringOver.picks
            : null
        }
        onDone={() => {
          bringOver.clear();
          setView("run");
        }}
        onClose={() => setView("run")}
        closeLabel={current === "editing" ? "Cancel" : "Skip setup"}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 text-xs text-muted-foreground">
          {setup.stored ? settingsSummary(setup.stored, mapApplies) : null}
        </p>
        <Button size="sm" variant="outline" onClick={() => setView("editing")}>
          <Icon icon={Settings02Icon} className="mr-1.5 size-4" />
          Edit import settings
        </Button>
      </div>
      <MigrationRun def={def} />
    </div>
  );
}
