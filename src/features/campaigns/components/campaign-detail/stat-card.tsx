import { memo } from "react";

import { DeltaBadge } from "@/campaigns/components/campaign-detail/delta-badge";

interface StatCardProps {
  label: string;
  value: string;
  delta?: number;
}

export const StatCard = memo(function StatCard({
  label,
  value,
  delta,
}: StatCardProps) {
  return (
    <div className="bg-card px-5 py-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
        {value}
      </p>
      <DeltaBadge
        delta={delta}
        className="mt-1 gap-1 text-xs"
        iconClassName="size-3.5"
      />
    </div>
  );
});
