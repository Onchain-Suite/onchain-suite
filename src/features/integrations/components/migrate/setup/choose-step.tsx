"use client";

import { useId, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

import type {
  MigrateDiscovery,
  MigrateSettings,
} from "@/integrations/contracts";
import {
  capGroups,
  groupCollections,
  LIST_PAGE,
} from "@/integrations/utils/migrate-display";

const numberFmt = new Intl.NumberFormat("en-US");

const ACTIVE_SINCE: readonly { value: string; label: string }[] = [
  { value: "any", label: "Any time" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "180", label: "Last 6 months" },
  { value: "365", label: "Last 12 months" },
];

/** The fixed choices, plus a saved window that is not one of them. */
function activeOptions(days: number | null) {
  if (days === null || ACTIVE_SINCE.some((o) => o.value === String(days))) {
    return ACTIVE_SINCE;
  }
  return [...ACTIVE_SINCE, { value: String(days), label: `Last ${days} days` }];
}

export interface ChooseStepProps {
  label: string;
  discovery: MigrateDiscovery;
  value: MigrateSettings;
  onChange: (patch: Partial<MigrateSettings>) => void;
}

/**
 * Step 1: what to bring. Everything, or chosen collections grouped by kind
 * with their counts; unsubscribed people and an activity window where the
 * source can filter by them.
 */
export function ChooseStep({
  label,
  discovery,
  value,
  onChange,
}: ChooseStepProps) {
  const ids = useId();
  const [limit, setLimit] = useState(LIST_PAGE);
  const groups = useMemo(
    () => groupCollections(discovery.collections),
    [discovery.collections]
  );
  const shown = useMemo(() => capGroups(groups, limit), [groups, limit]);
  const chosen = useMemo(
    () => new Set(value.selection.collectionIds),
    [value.selection.collectionIds]
  );
  const everything = value.selection.mode === "all";
  const total = discovery.collections.length;

  const toggle = (id: string, on: boolean) => {
    const next = new Set(chosen);
    if (on) next.add(id);
    else next.delete(id);
    onChange({ selection: { mode: "some", collectionIds: [...next] } });
  };

  return (
    <div className="space-y-4 text-sm">
      {discovery.account.label ? (
        <p className="text-muted-foreground">
          Connected to{" "}
          <span className="font-medium text-foreground">
            {discovery.account.label}
          </span>
          .
        </p>
      ) : null}

      {total === 0 ? (
        <p className="text-muted-foreground">
          {label} has nothing to pick from, so everyone comes across.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor={`${ids}-all`} className="font-normal">
              Everything in {label}
            </Label>
            <Switch
              id={`${ids}-all`}
              checked={everything}
              onCheckedChange={(on) =>
                onChange({
                  selection: {
                    mode: on ? "all" : "some",
                    collectionIds: value.selection.collectionIds,
                  },
                })
              }
            />
          </div>

          {everything ? null : (
            <div className="max-h-72 space-y-3 overflow-y-auto rounded-lg border border-border p-3">
              {shown.map((g) => (
                <fieldset key={g.kind} className="space-y-1.5">
                  <legend className="text-xs font-medium text-foreground">
                    {g.label}
                  </legend>
                  {g.items.map((c) => {
                    const id = `${ids}-c-${c.id}`;
                    return (
                      <div key={c.id} className="flex items-center gap-2">
                        <Checkbox
                          id={id}
                          checked={chosen.has(c.id)}
                          onCheckedChange={(v) => toggle(c.id, v === true)}
                        />
                        <Label
                          htmlFor={id}
                          className="flex-1 truncate font-normal"
                        >
                          {c.name}
                        </Label>
                        {c.count !== null ? (
                          <span className="text-xs tabular-nums text-muted-foreground">
                            {numberFmt.format(c.count)}
                          </span>
                        ) : null}
                      </div>
                    );
                  })}
                </fieldset>
              ))}
              {total > limit ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setLimit((n) => n + LIST_PAGE)}
                >
                  Show more ({numberFmt.format(total - limit)} left)
                </Button>
              ) : null}
            </div>
          )}
        </div>
      )}

      {discovery.supports.unsubscribed ? (
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <Label htmlFor={`${ids}-unsub`} className="font-normal">
              Include unsubscribed contacts
            </Label>
            <p className="text-xs text-muted-foreground">
              They come in suppressed and are never mailed.
            </p>
          </div>
          <Switch
            id={`${ids}-unsub`}
            checked={value.includeUnsubscribed}
            onCheckedChange={(on) => onChange({ includeUnsubscribed: on })}
          />
        </div>
      ) : null}

      {discovery.supports.activeSince ? (
        <div className="space-y-1.5">
          <Label htmlFor={`${ids}-active`} className="text-xs">
            Active since
          </Label>
          <Select
            value={
              value.activeSinceDays === null
                ? "any"
                : String(value.activeSinceDays)
            }
            onValueChange={(v) =>
              onChange({ activeSinceDays: v === "any" ? null : Number(v) })
            }
          >
            <SelectTrigger id={`${ids}-active`} className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {activeOptions(value.activeSinceDays).map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
    </div>
  );
}
