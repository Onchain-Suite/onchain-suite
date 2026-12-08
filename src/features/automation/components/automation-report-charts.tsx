"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";

import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

import { cn } from "@/lib/utils";

import type { AutomationReportRow } from "../automation-report.service";
import { ChartCard } from "./report-charts/chart-card";
import { Legend } from "./report-charts/legend";
import { NoValue } from "@/automation/components/no-value";
import { CHART_HEIGHT, SERIES } from "@/automation/constants/report-charts";
import { axisLabel, formatCount } from "@/automation/utils/report-chart-format";

/* ------------------------------------------------------------------ */
/* Emails vs company emails                                            */
/* ------------------------------------------------------------------ */

const DOMAIN_CONFIG = {
  company: { label: SERIES.company.label, color: SERIES.company.color },
  consumer: { label: SERIES.consumer.label, color: SERIES.consumer.color },
} satisfies ChartConfig;

export interface CompanyDomainChartProps {
  companyDomain: number;
  consumerDomain: number;
  totalEmails: number;
  truncated: boolean;
}

export function CompanyDomainChart({
  companyDomain,
  consumerDomain,
  totalEmails,
  truncated,
}: CompanyDomainChartProps) {
  const data = [
    { key: "company", name: SERIES.company.label, value: companyDomain },
    { key: "consumer", name: SERIES.consumer.label, value: consumerDomain },
  ];
  const share = totalEmails > 0 ? (companyDomain / totalEmails) * 100 : null;

  return (
    <ChartCard
      title="Emails vs company emails"
      description="Every email on file, split by whether the domain belongs to a company."
      isEmpty={totalEmails === 0}
      emptyLabel="No contacts have an email address yet"
    >
      <div className={cn("relative w-full", CHART_HEIGHT)}>
        <ChartContainer
          config={DOMAIN_CONFIG}
          className="aspect-auto h-full w-full"
        >
          <PieChart>
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dot" />}
            />
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="88%"
              paddingAngle={2}
              strokeWidth={0}
            >
              {data.map((slice) => (
                <Cell key={slice.key} fill={`var(--color-${slice.key})`} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
        {/* Centre readout rather than a fifth tile - the ring already carries
            the split, so the middle is the only space worth spending. */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
            {formatCount(totalEmails)}
          </span>
          <span className="text-xs text-muted-foreground">emails on file</span>
        </div>
      </div>
      <Legend
        className="mt-4"
        items={[
          {
            label: SERIES.company.label,
            color: SERIES.company.color,
            value: formatCount(companyDomain),
          },
          {
            label: SERIES.consumer.label,
            color: SERIES.consumer.color,
            value: formatCount(consumerDomain),
          },
        ]}
      />
      <p className="mt-2 text-xs text-muted-foreground">
        {share === null
          ? "No emails to measure."
          : `${share.toFixed(1)}% of emails are on a company domain.`}
        {truncated ? " Sampled from the contacts scanned so far." : ""}
      </p>
    </ChartCard>
  );
}

/* ------------------------------------------------------------------ */
/* Delivery funnel                                                     */
/* ------------------------------------------------------------------ */

const FUNNEL_CONFIG = {
  value: { label: "Emails", color: SERIES.captured.color },
} satisfies ChartConfig;

export interface DeliveryFunnelChartProps {
  delivered: number;
  opened: number;
  clicked: number;
}

export function DeliveryFunnelChart({
  delivered,
  opened,
  clicked,
}: DeliveryFunnelChartProps) {
  const data = [
    { stage: "Delivered", value: delivered },
    { stage: "Opened", value: opened },
    { stage: "Clicked", value: clicked },
  ];

  return (
    <ChartCard
      title="Delivery funnel"
      description="How many of the delivered emails were opened, then clicked."
      isEmpty={delivered === 0}
      emptyLabel="No messages delivered yet"
    >
      <ChartContainer
        config={FUNNEL_CONFIG}
        className={cn("aspect-auto w-full", CHART_HEIGHT)}
      >
        <BarChart data={data} layout="vertical" margin={{ left: 4, right: 16 }}>
          <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
          <XAxis
            type="number"
            tickFormatter={(value: number) => formatCount(value)}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="stage"
            width={72}
            tickLine={false}
            axisLine={false}
          />
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent hideLabel />}
          />
          <Bar
            dataKey="value"
            fill="var(--color-value)"
            radius={[0, 4, 4, 0]}
            barSize={22}
          />
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}

/* ------------------------------------------------------------------ */
/* Captured by automation                                              */
/* ------------------------------------------------------------------ */

const CAPTURED_CONFIG = {
  captured: { label: SERIES.captured.label, color: SERIES.captured.color },
} satisfies ChartConfig;

export interface CapturedByAutomationChartProps {
  rows: AutomationReportRow[];
  limit?: number;
}

export function CapturedByAutomationChart({
  rows,
  limit = 8,
}: CapturedByAutomationChartProps) {
  const ranked = [...rows]
    .filter((row) => row.captured > 0)
    .sort((a, b) => b.captured - a.captured);
  const shown = ranked.slice(0, limit);
  const rest = ranked.slice(limit);
  const restTotal = rest.reduce((acc, row) => acc + row.captured, 0);

  const data = shown.map((row) => ({
    name: axisLabel(row.name),
    captured: row.captured,
  }));
  // Fold the tail into one bar instead of truncating silently - a chart that
  // stops at 8 of 30 automations is a lie about the total.
  if (restTotal > 0) {
    data.push({
      name: `Other (${formatCount(rest.length)})`,
      captured: restTotal,
    });
  }

  return (
    <ChartCard
      title="Enrolments by automation"
      description={`Entries into each automation${
        rest.length > 0 ? `, top ${formatCount(shown.length)}` : ""
      }.`}
      isEmpty={data.length === 0}
      emptyLabel="No automation has enrolled a contact yet"
    >
      <ChartContainer
        config={CAPTURED_CONFIG}
        className={cn("aspect-auto w-full", CHART_HEIGHT)}
      >
        <BarChart
          data={data}
          layout="vertical"
          margin={{ left: 4, right: 16, top: 4, bottom: 4 }}
        >
          <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
          <XAxis
            type="number"
            tickFormatter={(value: number) => formatCount(value)}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={148}
            tickLine={false}
            axisLine={false}
          />
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent hideLabel />}
          />
          <Bar
            dataKey="captured"
            fill="var(--color-captured)"
            radius={[0, 4, 4, 0]}
            barSize={16}
          />
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}

/* ------------------------------------------------------------------ */
/* Open rate vs CTR by automation                                      */
/* ------------------------------------------------------------------ */

const RATE_CONFIG = {
  openRate: { label: SERIES.open.label, color: SERIES.open.color },
  clickRate: { label: SERIES.ctr.label, color: SERIES.ctr.color },
} satisfies ChartConfig;

export function EngagementByAutomationChart({
  rows,
  limit = 8,
}: CapturedByAutomationChartProps) {
  const ranked = [...rows]
    .filter(
      (row) =>
        row.statsAvailable &&
        row.delivered > 0 &&
        row.openRate !== null &&
        row.clickRate !== null
    )
    .sort((a, b) => (b.openRate ?? 0) - (a.openRate ?? 0))
    .slice(0, limit);

  const data = ranked.map((row) => ({
    name: axisLabel(row.name, 14),
    openRate: Number((row.openRate ?? 0).toFixed(1)),
    clickRate: Number((row.clickRate ?? 0).toFixed(1)),
  }));

  return (
    <ChartCard
      title="Open rate vs CTR by automation"
      description="Per-automation engagement; the tiles above show the org-wide rate."
      isEmpty={data.length === 0}
      emptyLabel="No automation has delivered an email yet"
    >
      <ChartContainer
        config={RATE_CONFIG}
        className={cn("aspect-auto w-full", CHART_HEIGHT)}
      >
        <BarChart data={data} margin={{ left: 0, right: 8 }}>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis
            dataKey="name"
            tickLine={false}
            axisLine={false}
            interval={0}
            height={48}
            angle={-30}
            textAnchor="end"
          />
          <YAxis
            tickFormatter={(value: number) => `${value}%`}
            tickLine={false}
            axisLine={false}
            width={40}
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                indicator="dot"
                formatter={(value) => (
                  <span className="font-medium tabular-nums">
                    {typeof value === "number" ? (
                      `${value.toFixed(1)}%`
                    ) : (
                      <NoValue />
                    )}
                  </span>
                )}
              />
            }
          />
          <Bar
            dataKey="openRate"
            fill="var(--color-openRate)"
            radius={[4, 4, 0, 0]}
            barSize={14}
          />
          <Bar
            dataKey="clickRate"
            fill="var(--color-clickRate)"
            radius={[4, 4, 0, 0]}
            barSize={14}
          />
        </BarChart>
      </ChartContainer>
      <Legend
        className="mt-4"
        items={[
          { label: SERIES.open.label, color: SERIES.open.color },
          { label: SERIES.ctr.label, color: SERIES.ctr.color },
        ]}
      />
    </ChartCard>
  );
}
