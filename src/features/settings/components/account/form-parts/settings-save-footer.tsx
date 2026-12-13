import { memo } from "react";

import { Button } from "@/components/ui/button";

interface SettingsSaveFooterProps {
  /** Owners and admins get the button; everyone else gets `readOnlyNote`. */
  canEdit: boolean;
  disabled: boolean;
  pending: boolean;
  onSave: () => void;
  readOnlyNote: string;
}

/** The "Save changes" row shared by the org-wide settings cards. */
export const SettingsSaveFooter = memo(function SettingsSaveFooter({
  canEdit,
  disabled,
  pending,
  onSave,
  readOnlyNote,
}: SettingsSaveFooterProps) {
  if (!canEdit) {
    return <p className="text-xs text-muted-foreground">{readOnlyNote}</p>;
  }
  return (
    <div className="flex justify-end">
      <Button
        type="button"
        className="rounded-xl"
        disabled={disabled}
        onClick={onSave}
      >
        {pending ? "Saving…" : "Save changes"}
      </Button>
    </div>
  );
});
