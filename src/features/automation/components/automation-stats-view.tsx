"use client";

import type { ReactElement } from "react";

import { useStatsView } from "../hooks/use-stats-view";
import {
  AutomationTrendChart,
  CapturedByAutomationChart,
  CompanyDomainChart,
  DeliveryFunnelChart,
  EngagementByAutomationChart,
} from "./automation-report-charts";
import { AutomationStatsSkeleton } from "./automation-stats-skeleton";
import { EmailKindsPanel } from "./email-kinds-panel";
import { AutomationReportTable } from "./stats-view/automation-report-table";
import { RateMeter } from "./stats-view/rate-meter";
import { StatStrip } from "./stats-view/stat-strip";
import { StatsErrorState } from "./stats-view/stats-error-state";
import { StatsFootnotes } from "./stats-view/stats-footnotes";
import { StatsToolbar } from "./stats-view/stats-toolbar";
import { EMAIL_KINDS_SCOPE } from "@/automation/constants/stats-view";

/**
 * The Stats tab: every number the automations feature reports, read across the
 * whole workspace rather than per automation.
 */
export function AutomationStatsView(): ReactElement {
  const view = useStatsView();

  if (view.status === "loading") return <AutomationStatsSkeleton />;
  if (view.status === "error") {
    return <StatsErrorState message={view.message} onRetry={view.refresh} />;
  }

  const { report, domains, trend } = view;
  const { totals, rows } = report;

  return (
    <div className="space-y-8">
      <StatsToolbar
        progress={view.progress}
        updatedAt={view.updatedAt}
        isRefreshing={view.isRefreshing}
        onRefresh={view.refresh}
      />

      <StatStrip tiles={view.tiles} />

      {/* Contacts, not enrolments: someone in three flows counts once, so
          this is not the sum of each automation's own figure. */}
      <EmailKindsPanel kinds={totals.emailKinds} scope={EMAIL_KINDS_SCOPE} />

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

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {view.meters.map((meter) => (
          <RateMeter
            key={meter.key}
            label={meter.label}
            value={meter.value}
            hint={meter.hint}
          />
        ))}
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">
          Enrolments by automation
        </h2>
        <AutomationReportTable rows={rows} />
        <StatsFootnotes report={report} domains={domains} />
      </section>
    </div>
  );
}

export default AutomationStatsView;
