"use client";

import { Alert02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import {
  AnalyticsCard,
  CardEmpty,
  CardError,
  CardLoading,
} from "../analytics-card";
import { AnalyticsFunnelChart } from "../charts";
import { useAnalyticsPeriod } from "@/analytics/hooks/use-analytics-period";
import { useAnalyticsSources } from "@/analytics/hooks/use-analytics-source";
import { formatCount } from "@/analytics/utils/format";
import { campaignFunnelSteps, worstDrop } from "@/analytics/utils/funnel";

const ExclamationTriangleIcon = hugeicon(
  Alert02Icon,
  "ExclamationTriangleIcon"
);

/** Reached, engaged, clicked, converted: every channel, with the biggest leak named. */
export function CampaignFunnelCard() {
  const period = useAnalyticsPeriod();
  const { data, loading, error } = useAnalyticsSources(
    ["campaigns", "attribution"],
    period
  );
  const steps = campaignFunnelSteps(data.campaigns, data.attribution);
  const worst = worstDrop(steps);
  const hasConversions = steps.some((s) => s.name === "Converted");

  return (
    <AnalyticsCard
      title="Campaign funnel"
      meta="Email and in-app push"
      span={2}
      foot={
        hasConversions
          ? undefined
          : "Converted appears once you choose which on-chain events count as conversions."
      }
    >
      {loading ? (
        <CardLoading />
      ) : error ? (
        <CardError error={error} />
      ) : !steps[0] || steps[0].value === 0 ? (
        <CardEmpty reason="No message was delivered in this period, so there is no funnel yet." />
      ) : (
        <>
          <AnalyticsFunnelChart steps={steps} />
          {worst ? (
            <p className="an-worst">
              <ExclamationTriangleIcon aria-hidden="true" />
              Biggest drop-off: {worst.from.toLowerCase()} to{" "}
              {worst.to.toLowerCase()}, {formatCount(worst.lost)} lost (
              {worst.pctOfTop}% of everyone reached).
            </p>
          ) : null}
        </>
      )}
    </AnalyticsCard>
  );
}
