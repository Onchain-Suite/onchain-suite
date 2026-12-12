import { AutomationReportRow } from "./automation-report-row";
import type { AutomationReportRow as ReportRow } from "@/automation/automation-report.service";
import { REPORT_COLUMNS } from "@/automation/constants/stats-view";

interface AutomationReportTableProps {
  rows: ReportRow[];
}

export function AutomationReportTable({ rows }: AutomationReportTableProps) {
  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
        <p className="text-sm font-semibold text-foreground">
          No automations to report on
        </p>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          Once an automation captures its first contact, its numbers appear
          here.
        </p>
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {REPORT_COLUMNS.map((column) => (
                <th key={column.label} className={column.className}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <AutomationReportRow key={row.id} row={row} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
