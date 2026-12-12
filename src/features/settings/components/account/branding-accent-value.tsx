import { memo } from "react";

interface BrandingAccentValueProps {
  accent: string;
  /** Editing is locked: no org yet, or a save is in flight. */
  disabled: boolean;
  saving: boolean;
  onEdit: () => void;
}

/** The "Accent colour" cell: swatch, hex code and an Edit link. */
export const BrandingAccentValue = memo(function BrandingAccentValue({
  accent,
  disabled,
  saving,
  onEdit,
}: BrandingAccentValueProps) {
  return (
    <span className="flex items-center gap-2">
      <button
        type="button"
        onClick={onEdit}
        disabled={disabled}
        aria-label="Edit accent colour"
        className="h-4 w-4 shrink-0 rounded ring-1 ring-border transition-transform hover:scale-110 disabled:cursor-not-allowed"
        style={{ backgroundColor: accent }}
      />
      <span className="font-mono uppercase">{accent}</span>
      <button
        type="button"
        onClick={onEdit}
        disabled={disabled}
        className="text-xs font-medium text-link hover:underline disabled:opacity-60"
      >
        {saving ? "Saving…" : "Edit"}
      </button>
    </span>
  );
});
