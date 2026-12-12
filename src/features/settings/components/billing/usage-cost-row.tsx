import { memo } from "react";

import { formatCount, formatUsd } from "@/utils/number-format";

import type { PricedUsageLine } from "@/billing/contracts";
import { pricedRateUnit } from "@/settings/utils/priced-usage";

export interface UsageCostRowProps {
  line: PricedUsageLine;
}

/** One meter's usage, rate and cost. */
export const UsageCostRow = memo(function UsageCostRow({
  line,
}: UsageCostRowProps) {
  return (
    <tr className="border-b border-border/60">
      <td className="py-2 text-foreground">{line.label}</td>
      <td className="py-2 text-right tabular-nums text-muted-foreground">
        {formatCount(line.used)} <span className="text-xs">{line.unit}</span>
      </td>
      <td className="py-2 text-right tabular-nums text-muted-foreground">
        {formatUsd(line.unitCostUsd)}/{pricedRateUnit(line.unit)}
      </td>
      <td className="py-2 text-right tabular-nums text-foreground">
        {formatUsd(line.costUsd)}
      </td>
    </tr>
  );
});
