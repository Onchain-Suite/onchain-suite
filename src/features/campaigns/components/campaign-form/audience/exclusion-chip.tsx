import { Tick02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";

import { cn } from "@/lib/utils";

import type { ExclusionRow } from "@/campaigns/utils/audience-step-exclusions";

interface ExclusionChipProps {
  row: ExclusionRow;
  onToggle: () => void;
}

export function ExclusionChip({ row, onToggle }: ExclusionChipProps) {
  const className = cn(
    "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm",
    row.toggle && "transition-colors hover:border-primary/40",
    row.applied
      ? "border-primary/40 bg-primary/[0.08] text-link"
      : "border-border bg-card text-muted-foreground"
  );
  const content = (
    <>
      {row.applied ? (
        <Icon icon={Tick02Icon} className="size-4" />
      ) : (
        <span className="size-4" aria-hidden="true" />
      )}
      {row.label}
      {row.count !== null ? (
        <span className="tabular-nums opacity-70">
          · {row.count.toLocaleString()}
        </span>
      ) : null}
    </>
  );
  if (row.toggle) {
    return (
      <button
        type="button"
        aria-pressed={row.applied}
        onClick={onToggle}
        title={row.hint}
        className={className}
      >
        {content}
      </button>
    );
  }
  return (
    <span title={row.hint} className={className}>
      {content}
    </span>
  );
}
