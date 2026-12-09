"use client";

import {
  ChartDecreaseIcon,
  ChartIncreaseIcon,
  InformationCircleIcon as InformationCircleGlyph,
} from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Skeleton } from "@/components/ui/skeleton";

import { useAnalyticsPeriod } from "@/analytics/hooks/use-analytics-period";
import { useAnalyticsSource } from "@/analytics/hooks/use-analytics-source";
import { headlineKpis } from "@/analytics/utils/kpis";

const ArrowTrendingDownIcon = hugeicon(
  ChartDecreaseIcon,
  "ArrowTrendingDownIcon"
);
const ArrowTrendingUpIcon = hugeicon(ChartIncreaseIcon, "ArrowTrendingUpIcon");
const InformationCircleIcon = hugeicon(
  InformationCircleGlyph,
  "InformationCircleIcon"
);

/** The headline numbers for the period, each against the period before it. */
export function KpiStrip() {
  const period = useAnalyticsPeriod();
  const overview = useAnalyticsSource("overview", period);
  const campaigns = useAnalyticsSource("campaigns", period);

  if (overview.isLoading)
    return <Skeleton className="an-bfull h-[84px] w-full rounded-lg" />;
  const items = headlineKpis(
    overview.data?.kpis,
    campaigns.data?.totals?.messagesSent
  );

  return (
    <div
      className="an-strip an-bfull"
      role="group"
      aria-label={`Headline numbers, last ${period.replace("d", " days")}`}
    >
      {items.map((it) => (
        <div key={it.label} className="an-kpi">
          <span className="an-kpi__lbl" title={it.hint}>
            {it.label}
            <InformationCircleIcon aria-hidden="true" />
          </span>
          {it.value === null ? (
            <b className="an-kpi__nil">Not measured yet</b>
          ) : (
            <b>{it.value}</b>
          )}
          {it.delta ? (
            <span className={`an-delta an-delta--${it.delta.tone}`}>
              {it.delta.tone === "up" ? (
                <ArrowTrendingUpIcon aria-hidden="true" />
              ) : null}
              {it.delta.tone === "down" ? (
                <ArrowTrendingDownIcon aria-hidden="true" />
              ) : null}
              {it.delta.text} vs previous
            </span>
          ) : (
            <span className="an-delta an-delta--flat">
              {it.value === null ? " " : "No earlier period to compare"}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
