import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import { HoldoutPctField } from "./holdout-pct-field";
import { SUGGESTED_GLOBAL_PCT } from "@/settings/holdout.service";
import type { HoldoutController } from "@/settings/hooks/use-holdout-policy";
import { formatRotatedAt, showsPctError } from "@/settings/utils/holdout-draft";

interface HoldoutGlobalSectionProps {
  holdout: HoldoutController;
}

export function HoldoutGlobalSection({ holdout }: HoldoutGlobalSectionProps) {
  const { policy, draft, canEdit, busy } = holdout;
  const rotatedOn = policy ? formatRotatedAt(policy.rotatedAt) : null;
  return (
    <section className="space-y-3 border-t border-border/50 pt-5">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <Label
            htmlFor="holdout-global-enabled"
            className="cursor-pointer text-sm font-medium"
          >
            Programme-wide global control
          </Label>
          <p className="text-xs text-muted-foreground">
            A rotating slice of every send, held back to measure your whole
            programme over time - on top of each campaign&apos;s own control.
          </p>
        </div>
        <Switch
          id="holdout-global-enabled"
          checked={draft.globalEnabled}
          disabled={!canEdit || busy}
          onCheckedChange={holdout.setGlobalEnabled}
          className="data-[state=checked]:bg-primary"
        />
      </div>
      {draft.globalEnabled ? (
        <HoldoutPctField
          id="holdout-global-pct"
          value={draft.globalPct}
          onChange={holdout.setGlobalPct}
          disabled={!canEdit || busy}
          suggested={SUGGESTED_GLOBAL_PCT}
          offerSuggestion={canEdit && Number(draft.globalPct) === 0}
          busy={busy}
          aria-label="Global control percentage"
        />
      ) : null}
      {draft.globalEnabled && showsPctError(draft.globalPct) ? (
        <p className="text-xs text-destructive">
          Enter a number between 0 and 100.
        </p>
      ) : null}
      {canEdit ? (
        <div className="flex items-center gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-lg"
            disabled={busy}
            onClick={holdout.rotate}
          >
            {holdout.rotating ? "Rotating…" : "Rotate seed"}
          </Button>
          <span className="text-xs text-muted-foreground">
            {rotatedOn ? `Last rotated ${rotatedOn}` : "Never rotated"}
          </span>
        </div>
      ) : null}
    </section>
  );
}
