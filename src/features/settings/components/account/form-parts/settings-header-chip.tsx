import { memo, type ReactNode } from "react";

interface SettingsHeaderChipProps {
  children: ReactNode;
}

/** The small status chip in a settings card header ("3 every 7 days", "On"). */
export const SettingsHeaderChip = memo(function SettingsHeaderChip({
  children,
}: SettingsHeaderChipProps) {
  return (
    <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
      {children}
    </span>
  );
});
