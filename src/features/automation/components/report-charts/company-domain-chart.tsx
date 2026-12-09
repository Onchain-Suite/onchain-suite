import { Cell, Pie, PieChart } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

import { cn } from "@/lib/utils";

import { ChartCard } from "./chart-card";
import { Legend } from "./legend";
import { NoValue } from "@/automation/components/no-value";
import {
  CHART_HEIGHT,
  DOMAIN_CONFIG,
  DOMAIN_DESCRIPTION,
  SERIES,
} from "@/automation/constants/report-charts";
import { formatCount } from "@/automation/utils/report-chart-format";
import { companyShare } from "@/automation/utils/report-charts";

export interface CompanyDomainChartProps {
  /** Null when the domain lookup failed or is pending (unknown, not 0). */
  companyDomain: number | null;
  consumerDomain: number | null;
  totalEmails: number | null;
  truncated: boolean;
}

export function CompanyDomainChart({
  companyDomain,
  consumerDomain,
  totalEmails,
  truncated,
}: CompanyDomainChartProps) {
  if (totalEmails === null || companyDomain === null || consumerDomain === null)
    return (
      <ChartCard
        title="Emails vs company emails"
        description={DOMAIN_DESCRIPTION}
        isEmpty
        emptyLabel={<NoValue />}
      />
    );
  const data = [
    { key: "company", name: SERIES.company.label, value: companyDomain },
    { key: "consumer", name: SERIES.consumer.label, value: consumerDomain },
  ];
  const share = companyShare(companyDomain, totalEmails);

  return (
    <ChartCard
      title="Emails vs company emails"
      description={DOMAIN_DESCRIPTION}
      isEmpty={totalEmails === 0}
      emptyLabel="No emails to measure."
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
        {`${share.toFixed(1)}% of emails are on a company domain.`}
        {truncated ? " Sampled from the contacts scanned so far." : ""}
      </p>
    </ChartCard>
  );
}
