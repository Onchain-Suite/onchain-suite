import { memo } from "react";

import type { AllowanceRow } from "@/billing/types/plan-picker";

interface IncludedRowsProps {
  rows: AllowanceRow[];
}

/** Allowance rows: label left, mono value right. */
export const IncludedRows = memo(function IncludedRows({
  rows,
}: IncludedRowsProps) {
  return (
    <dl className="grid gap-1.5 text-sm sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="flex items-baseline justify-between gap-3 border-b border-border/60 py-1.5"
        >
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-medium tabular-nums text-foreground">{value}</dd>
        </div>
      ))}
    </dl>
  );
});
