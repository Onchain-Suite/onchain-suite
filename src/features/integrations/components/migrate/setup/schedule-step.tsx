"use client";

import { useId } from "react";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";

import { PreviewTable } from "./preview-table";
import { SetupError } from "./setup-error";
import type {
  MigrateSchedule,
  MigrateSettings,
} from "@/integrations/contracts";
import { useMigratePreview } from "@/integrations/hooks/use-migrate-setup";
import type { MigrateSetupLimits } from "@/integrations/types/migrate-setup";

const SCHEDULES: readonly { value: MigrateSchedule; label: string }[] = [
  { value: "once", label: "Once" },
  { value: "hourly", label: "Every hour" },
  { value: "daily", label: "Every day" },
];

export interface ScheduleStepProps {
  connector: string;
  label: string;
  canSchedule: boolean;
  /** What preview this source can give (see migrate-setup-limits). */
  preview: MigrateSetupLimits["preview"];
  /** The settings as they would be saved; the preview reads with them. */
  payload: MigrateSettings;
  onChange: (patch: Partial<MigrateSettings>) => void;
}

/**
 * Step 4: how often to bring new people across, and the first rows these
 * settings would bring, before anything is saved.
 */
export function ScheduleStep({
  connector,
  label,
  canSchedule,
  preview: previewKind,
  payload,
  onChange,
}: ScheduleStepProps) {
  const ids = useId();
  const chosen =
    payload.selection.mode === "some" &&
    payload.selection.collectionIds.length > 0;
  const canPreview =
    previewKind === "full" || (previewKind === "needs-selection" && chosen);
  const preview = useMigratePreview(connector, payload, canPreview);

  return (
    <div className="space-y-4 text-sm">
      {canSchedule ? (
        <fieldset className="space-y-2">
          <legend className="text-xs font-medium text-foreground">
            Bring people across
          </legend>
          <RadioGroup
            value={payload.schedule}
            onValueChange={(v) => {
              const o = SCHEDULES.find((x) => x.value === v);
              if (o) onChange({ schedule: o.value });
            }}
            className="flex flex-wrap gap-4"
          >
            {SCHEDULES.map((o) => (
              <div key={o.value} className="flex items-center gap-2">
                <RadioGroupItem id={`${ids}-${o.value}`} value={o.value} />
                <Label htmlFor={`${ids}-${o.value}`} className="font-normal">
                  {o.label}
                </Label>
              </div>
            ))}
          </RadioGroup>
          {payload.schedule !== "once" ? (
            <p className="text-xs text-muted-foreground">
              After the first run, only new and changed people in {label} come
              across.
            </p>
          ) : null}
        </fieldset>
      ) : (
        <p className="text-muted-foreground">
          {label} is brought across once. Run it again any time from here.
        </p>
      )}

      {previewKind === "none" ? (
        <p className="text-muted-foreground">
          Preview isn&apos;t available for {label}; the import follows these
          settings.
        </p>
      ) : !canPreview ? (
        <p className="text-muted-foreground">
          Pick at least one list in the first step to see a preview from {label}
          .
        </p>
      ) : preview.isLoading ? (
        <div
          role="status"
          aria-label="Loading a preview"
          className="space-y-1.5"
        >
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : preview.error ? (
        <SetupError
          title="Couldn't load a preview"
          message={preview.error.message}
          onRetry={() => preview.refetch()}
        />
      ) : preview.data ? (
        <PreviewTable rows={preview.data.rows} total={preview.data.total} />
      ) : null}
    </div>
  );
}
