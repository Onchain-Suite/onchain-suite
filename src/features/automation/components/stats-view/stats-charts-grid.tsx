"use client";

import type { ReactElement } from "react";

import {
  AutomationTrendChart,
  CapturedByAutomationChart,
  CompanyDomainChart,
  DeliveryFunnelChart,
  EngagementByAutomationChart,
} from "../automation-report-charts";
import type { EmailDomainSummary } from "@/audience";
import type { AutomationTimeSeriesPoint } from "@/automation/contracts";
import type {
  AutomationReportRow,
  AutomationReportTotals,
} from "@/automation/types/automation-report";

export interface StatsChartsGridProps {
  trend: AutomationTimeSeriesPoint[] | undefined;
  domains: EmailDomainSummary | undefined;
  totals: AutomationReportTotals;
  rows: AutomationReportRow[];
}

/** The Stats tab's five charts. Loaded lazily so Recharts is off the route's first-load JS. */
export default function StatsChartsGrid({
  trend,
  domains,
  totals,
  rows,
}: StatsChartsGridProps): ReactElement {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {trend ? <AutomationTrendChart series={trend} /> : null}
      <CompanyDomainChart
        companyDomain={domains?.companyDomain ?? null}
        consumerDomain={domains?.consumerDomain ?? null}
        totalEmails={domains?.withEmail ?? null}
        truncated={false}
      />
      <DeliveryFunnelChart
        delivered={totals.delivered}
        opened={totals.opened}
        clicked={totals.clicked}
      />
      <CapturedByAutomationChart rows={rows} />
      <EngagementByAutomationChart rows={rows} />
    </div>
  );
}
