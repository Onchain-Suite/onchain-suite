import { Edit02Icon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";

const PencilIcon = hugeicon(Edit02Icon, "PencilIcon");

interface CampaignNameEditorProps {
  name: string;
  isEditing: boolean;
  draft: string;
  disabled: boolean;
  onDraftChange: (value: string) => void;
  onStart: () => void;
  onSubmit: () => void;
  onCancel: () => void;
}

export const CampaignNameEditor = memo(function CampaignNameEditor({
  name,
  isEditing,
  draft,
  disabled,
  onDraftChange,
  onStart,
  onSubmit,
  onCancel,
}: CampaignNameEditorProps) {
  if (isEditing) {
    return (
      <input
        autoFocus
        value={draft}
        disabled={disabled}
        onChange={(e) => onDraftChange(e.target.value)}
        onBlur={onSubmit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") onCancel();
        }}
        aria-label="Campaign name"
        className="min-w-0 max-w-[16rem] rounded-md border border-input bg-background px-2 py-0.5 text-lg font-semibold text-foreground focus:ring-2 focus:ring-ring focus:outline-none sm:max-w-xs"
      />
    );
  }
  return (
    <button
      type="button"
      onClick={onStart}
      className="group/name flex min-w-0 items-center gap-1.5"
      title="Rename campaign"
    >
      <span className="truncate text-lg font-semibold text-foreground">
        {name}
      </span>
      <PencilIcon
        aria-hidden="true"
        className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/name:opacity-100"
      />
    </button>
  );
});
