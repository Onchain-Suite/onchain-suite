interface TeamRoleBadgeProps {
  label: string;
}

/** A role shown as text: the owner's, or any role for a read-only viewer. */
export function TeamRoleBadge({ label }: TeamRoleBadgeProps) {
  return (
    <span className="rounded-full border border-border/70 px-2.5 py-1 text-xs font-medium text-muted-foreground">
      {label}
    </span>
  );
}
