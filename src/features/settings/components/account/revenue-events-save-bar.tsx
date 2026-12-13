import { memo } from "react";

import { Button } from "@/components/ui/button";

interface RevenueEventsSaveBarProps {
  disabled: boolean;
  pending: boolean;
  onSave: () => void;
  onDiscard: () => void;
}

/** Save and Discard buttons, shown while there are unsaved edits. */
export const RevenueEventsSaveBar = memo(function RevenueEventsSaveBar({
  disabled,
  pending,
  onSave,
  onDiscard,
}: RevenueEventsSaveBarProps) {
  return (
    <div className="mt-4 flex gap-2">
      <Button size="sm" disabled={disabled} onClick={onSave}>
        {pending ? "Saving…" : "Save revenue events"}
      </Button>
      <Button size="sm" variant="ghost" onClick={onDiscard}>
        Discard changes
      </Button>
    </div>
  );
});
