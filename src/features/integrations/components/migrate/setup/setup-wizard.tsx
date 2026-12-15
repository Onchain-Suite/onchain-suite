"use client";

import { useCallback, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";

import { useMyOrgRole } from "@/hooks/client/use-my-org-role";

import { ChooseStep } from "./choose-step";
import { MapStep } from "./map-step";
import { RulesStep } from "./rules-step";
import { ScheduleStep } from "./schedule-step";
import { SetupStepper } from "./setup-stepper";
import type {
  MigrateDiscovery,
  MigrateFieldMapping,
  MigrateSettings,
} from "@/integrations/contracts";
import { bringOverFor } from "@/integrations/data/recipes/bring-over";
import { setupLimitsFor } from "@/integrations/data/recipes/migrate-setup-limits";
import { useSaveMigrateSettings } from "@/integrations/hooks/use-migrate-setup";
import type { ConnectorDef } from "@/integrations/types/connectors";
import { applyBringOver } from "@/integrations/utils/bring-over";
import {
  mergeSettings,
  SETUP_STEPS,
  stepError,
  toSettingsPayload,
} from "@/integrations/utils/migrate-settings";

export interface SetupWizardProps {
  def: ConnectorDef;
  discovery: MigrateDiscovery;
  saved: MigrateSettings | null;
  /** What was picked under "Migrate from <tool>" before connecting, laid over
   *  the first draft. Pass it only while nothing is saved. */
  picks?: string[] | null;
  /** After a successful save. */
  onDone: (saved: MigrateSettings) => void;
  /** Leave without saving: Skip the first time, Cancel when editing. */
  onClose: () => void;
  closeLabel: string;
}

/**
 * Choose, map, rules, schedule: four steps inside the migrate dialog, saved
 * in one PUT at the end. The draft lives here until then; nothing is written
 * on Next. Saving is OWNER/ADMIN only, as connecting is. The PUT and the
 * preview always carry a full field map, prefilled from the suggestions, so
 * a run brings across what the preview showed.
 */
export function SetupWizard({
  def,
  discovery,
  saved,
  picks = null,
  onDone,
  onClose,
  closeLabel,
}: SetupWizardProps) {
  const [draft, setDraft] = useState<MigrateSettings>(() => {
    const merged = mergeSettings(def.id, discovery, saved);
    const spec = bringOverFor(def.id);
    return spec ? applyBringOver(merged, discovery, spec, picks) : merged;
  });
  const [at, setAt] = useState(0);
  const [tried, setTried] = useState(false);
  const save = useSaveMigrateSettings(def.id);
  const { role } = useMyOrgRole();
  const canSave = role === "OWNER" || role === "ADMIN";

  const limits = setupLimitsFor(def.id);
  const step = SETUP_STEPS[at]?.id ?? "choose";
  const last = at === SETUP_STEPS.length - 1;
  const error = stepError(step, draft, limits.fieldMap);
  const payload = useMemo(() => toSettingsPayload(draft), [draft]);

  const patch = useCallback(
    (p: Partial<MigrateSettings>) => setDraft((d) => ({ ...d, ...p })),
    []
  );
  const setMapping = useCallback(
    (next: MigrateFieldMapping) =>
      setDraft((d) => ({
        ...d,
        fieldMap: d.fieldMap.map((m) => (m.source === next.source ? next : m)),
      })),
    []
  );

  const next = () => {
    setTried(true);
    if (error) return;
    setTried(false);
    setAt((n) => Math.min(n + 1, SETUP_STEPS.length - 1));
  };
  const back = () => {
    setTried(false);
    setAt((n) => Math.max(n - 1, 0));
  };
  const submit = () => {
    if (!canSave) return;
    save.mutate(payload, { onSuccess: (s) => onDone(s) });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h3 className="text-sm font-medium text-foreground">
          Set up the import
        </h3>
        <SetupStepper current={step} />
      </div>

      {step === "choose" ? (
        <ChooseStep
          label={def.label}
          discovery={discovery}
          value={draft}
          onChange={patch}
        />
      ) : null}
      {step === "map" ? (
        <MapStep
          label={def.label}
          fields={discovery.fields}
          fieldMap={draft.fieldMap}
          applies={limits.fieldMap}
          onMappingChange={setMapping}
        />
      ) : null}
      {step === "rules" ? (
        <RulesStep connector={def.id} value={draft} onChange={patch} />
      ) : null}
      {step === "schedule" ? (
        <ScheduleStep
          connector={def.id}
          label={def.label}
          canSchedule={discovery.supports.schedule}
          preview={limits.preview}
          payload={payload}
          onChange={patch}
        />
      ) : null}

      {tried && error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
      {last && !canSave ? (
        <p className="text-xs text-muted-foreground">
          Only a workspace owner or admin can save import settings.
        </p>
      ) : null}
      {save.error ? (
        <p role="alert" className="text-xs text-destructive">
          {save.error.message}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button size="sm" variant="ghost" onClick={onClose}>
          {closeLabel}
        </Button>
        <div className="flex gap-2">
          {at > 0 ? (
            <Button size="sm" variant="outline" onClick={back}>
              Back
            </Button>
          ) : null}
          {last ? (
            <Button
              size="sm"
              onClick={submit}
              disabled={!canSave || save.isPending}
            >
              {save.isPending ? "Saving…" : "Save and continue"}
            </Button>
          ) : (
            <Button size="sm" onClick={next}>
              Next
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
