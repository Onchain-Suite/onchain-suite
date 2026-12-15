"use client";

import {
  ChartDecreaseIcon,
  ChartIncreaseIcon,
  InformationCircleIcon,
} from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Skeleton } from "@/components/ui/skeleton";

import { useAnalyticsPeriod } from "@/analytics/hooks/use-analytics-period";
import { useAnalyticsSource } from "@/analytics/hooks/use-analytics-source";
import { headlineKpis } from "@/analytics/utils/kpis";

/** The headline numbers for the period, each against the period before it. */
export function KpiStrip() {
  const period = useAnalyticsPeriod();
  const overview = useAnalyticsSource("overview", period);
  const campaigns = useAnalyticsSource("campaigns", period);

  if (overview.isLoading)
    return <Skeleton className="an-bfull h-[96px] w-full rounded-xl" />;
  const items = headlineKpis(
    overview.data?.kpis,
    campaigns.data?.totals?.messagesSent
  );

  return (
    <Frame
      className="an-bfull"
      role="group"
      aria-label={`Headline numbers, last ${period.replace("d", " days")}`}
    >
      <FramePanel className="grid grid-cols-2 gap-px overflow-hidden bg-border p-0 md:grid-cols-3 xl:grid-cols-6">
        {items.map((it) => (
          <div
            key={it.label}
            className="flex min-w-0 flex-col gap-1.5 bg-card p-4"
          >
            <span
              className="flex items-center gap-1.5 text-xs text-muted-foreground"
              title={it.hint}
            >
              {it.label}
              <Icon
                icon={InformationCircleIcon}
                className="size-3.5 opacity-70"
              />
            </span>
            {it.value === null ? (
              <b className="text-[15px] font-medium text-muted-foreground">
                Not measured yet
              </b>
            ) : (
              <b className="text-2xl leading-tight font-semibold tabular-nums">
                {it.value}
              </b>
            )}
            {it.delta && it.delta.tone !== "flat" ? (
              <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <Badge
                  variant={
                    it.delta.tone === "up" ? "success-light" : "warning-light"
                  }
                  size="xs"
                >
                  <Icon
                    icon={
                      it.delta.tone === "up"
                        ? ChartIncreaseIcon
                        : ChartDecreaseIcon
                    }
                    className="size-3"
                  />
                  {it.delta.text}
                </Badge>
                vs previous
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">
                {it.value === null
                  ? " "
                  : it.delta
                    ? `${it.delta.text} vs previous`
                    : "No earlier period to compare"}
              </span>
            )}
          </div>
        ))}
      </FramePanel>
    </Frame>
  );
}
