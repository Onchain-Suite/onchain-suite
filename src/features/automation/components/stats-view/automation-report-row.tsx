import { ArrowUpRight03Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { memo } from "react";

import { hugeicon } from "@/components/common";

import { PRIVATE_ROUTES } from "@/config/app-routes";
import { cn } from "@/lib/utils";

import type { AutomationReportRow as ReportRow } from "@/automation/automation-report.service";
import { NoValue } from "@/automation/components/no-value";
import {
  FALLBACK_STATUS_TONE,
  STATUS_TONE,
} from "@/automation/constants/stats-view";
import { formatCount } from "@/automation/utils/report-chart-format";
import { formatPercent } from "@/automation/utils/stats-view";

const ArrowTopRightOnSquareIcon = hugeicon(
  ArrowUpRight03Icon,
  "ArrowTopRightOnSquareIcon"
);

interface AutomationReportRowProps {
  row: ReportRow;
}

const Percent = ({ value }: { value: number | null }) =>
  formatPercent(value) ?? <NoValue />;

export const AutomationReportRow = memo(function AutomationReportRow({
  row,
}: AutomationReportRowProps) {
  const tone = STATUS_TONE[row.status] ?? FALLBACK_STATUS_TONE;
  return (
    <tr className="border-b border-border last:border-0 hover:bg-muted/40">
      <td className="px-5 py-4">
        <Link
          href={PRIVATE_ROUTES.AUTOMATION(row.id)}
          className="group inline-flex items-center gap-1.5 font-medium text-foreground"
        >
          <span className="max-w-[18rem] truncate">{row.name}</span>
          <ArrowTopRightOnSquareIcon
            aria-hidden="true"
            className="h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
          />
        </Link>
      </td>
      <td className="px-4 py-4">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 text-xs font-medium capitalize",
            tone
          )}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          {row.status}
        </span>
      </td>
      <td className="px-4 py-4 text-right tabular-nums text-foreground">
        {formatCount(row.captured)}
      </td>
      <td className="px-4 py-4 text-right tabular-nums text-foreground">
        {row.statsAvailable ? formatCount(row.delivered) : <NoValue />}
      </td>
      <td className="px-4 py-4 text-right tabular-nums text-muted-foreground">
        <Percent value={row.openRate} />
      </td>
      <td className="px-4 py-4 text-right tabular-nums text-muted-foreground">
        <Percent value={row.clickRate} />
      </td>
      <td className="px-4 py-4 text-right tabular-nums text-foreground">
        <Percent value={row.completionRate} />
      </td>
    </tr>
  );
});
