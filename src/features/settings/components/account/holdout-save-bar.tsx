import { Button } from "@/components/ui/button";

import type { HoldoutController } from "@/settings/hooks/use-holdout-policy";

interface HoldoutSaveBarProps {
  holdout: HoldoutController;
}

export function HoldoutSaveBar({ holdout }: HoldoutSaveBarProps) {
  if (!holdout.canEdit) {
    return (
      <p className="text-xs text-muted-foreground">
        Only owners and admins can change the holdout policy.
      </p>
    );
  }
  return (
    <div className="flex justify-end">
      <Button
        type="button"
        className="rounded-xl"
        disabled={
          !holdout.isDirty ||
          !holdout.campaignValid ||
          !holdout.globalValid ||
          holdout.busy
        }
        onClick={holdout.save}
      >
        {holdout.saving ? "Saving…" : "Save changes"}
      </Button>
    </div>
  );
}
