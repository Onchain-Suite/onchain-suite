import { memo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

import { ORIGIN_ENVIRONMENT_OPTIONS } from "@/settings/constants/inapp-settings";
import type { AddOriginVariables } from "@/settings/hooks/use-inapp-settings-mutations";
import type {
  InAppEnvironment,
  InAppOrigin,
} from "@/settings/utils/inapp-status";

interface OriginsPanelProps {
  origins: InAppOrigin[];
  isLoading: boolean;
  isError: boolean;
  isAdding: boolean;
  isRemoving: boolean;
  onAdd: (vars: AddOriginVariables, onSuccess: () => void) => void;
  onRemove: (originId: string) => void;
}

const OriginsPanel = memo(function OriginsPanel({
  origins,
  isLoading,
  isError,
  isAdding,
  isRemoving,
  onAdd,
  onRemove,
}: OriginsPanelProps) {
  const [originInput, setOriginInput] = useState("");
  const [originEnv, setOriginEnv] = useState<InAppEnvironment>("production");

  return (
    <div className="space-y-6 rounded-xl border border-border/60 bg-muted/20 p-4">
      <form
        className="grid gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          onAdd({ origin: originInput, environment: originEnv }, () =>
            setOriginInput("")
          );
        }}
      >
        <div className="space-y-2">
          <Label className="text-sm font-medium text-foreground">
            Website or app
          </Label>
          <Input
            value={originInput}
            onChange={(e) => setOriginInput(e.target.value)}
            placeholder="https://app.example.com or app://com.example.app"
            className="h-10"
          />
          <p className="text-xs text-muted-foreground">
            For a mobile app, enter app:// followed by its iOS bundle ID or
            Android application ID.
          </p>
        </div>
        <div className="space-y-2">
          <Label className="text-sm font-medium text-foreground">
            Environment
          </Label>
          <Select
            value={originEnv}
            onValueChange={(v) => setOriginEnv(v as InAppEnvironment)}
          >
            <SelectTrigger className="h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ORIGIN_ENVIRONMENT_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2 lg:self-end">
          <Button
            type="submit"
            className="h-10 w-full sm:w-auto sm:px-6"
            disabled={isAdding}
          >
            Add
          </Button>
        </div>
      </form>

      <div className="space-y-3">
        {isLoading ? (
          <>
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </>
        ) : isError ? (
          <div className="text-sm text-destructive">Failed to load origins</div>
        ) : origins.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/70 bg-background/60 p-4 text-sm text-muted-foreground">
            No origins configured.
          </div>
        ) : (
          origins.map((o) => (
            <div
              key={o.id}
              className="flex flex-col gap-3 rounded-xl border border-border/60 bg-background/60 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="truncate font-mono text-sm text-foreground">
                  {o.origin}
                </div>
                <div className="mt-1 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                  {o.environment}
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="shrink-0"
                disabled={isRemoving}
                onClick={() => onRemove(o.id)}
                type="button"
              >
                Remove
              </Button>
            </div>
          ))
        )}
      </div>
    </div>
  );
});

export default OriginsPanel;
