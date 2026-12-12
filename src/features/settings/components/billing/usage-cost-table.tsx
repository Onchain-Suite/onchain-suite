import { formatUsd } from "@/utils/number-format";

import { UsageCostRow } from "./usage-cost-row";
import type { PricedUsageResponse } from "@/billing/contracts";

export interface UsageCostTableProps {
  data: PricedUsageResponse;
}

/** The plan's base line, each meter's line and the period total. */
export function UsageCostTable({ data }: UsageCostTableProps) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-border text-left text-xs text-muted-foreground">
          <th className="pb-2 font-medium">Item</th>
          <th className="pb-2 text-right font-medium">Used</th>
          <th className="pb-2 text-right font-medium">Rate</th>
          <th className="pb-2 text-right font-medium">Cost</th>
        </tr>
      </thead>
      <tbody>
        <tr className="border-b border-border/60">
          <td className="py-2 text-foreground">{data.plan.label} plan</td>
          <td className="py-2 text-right text-muted-foreground">-</td>
          <td className="py-2 text-right text-muted-foreground">base</td>
          <td className="py-2 text-right tabular-nums text-foreground">
            {formatUsd(data.planPriceUsd)}
          </td>
        </tr>
        {data.lines.map((line) => (
          <UsageCostRow key={line.meter} line={line} />
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td className="pt-3 text-sm font-medium text-foreground" colSpan={3}>
            Total this period
          </td>
          <td className="pt-3 text-right text-sm font-semibold tabular-nums text-foreground">
            {formatUsd(data.totalUsd)}
          </td>
        </tr>
      </tfoot>
    </table>
  );
}
