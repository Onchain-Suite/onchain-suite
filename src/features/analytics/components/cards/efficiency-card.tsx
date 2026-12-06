"use client";

import { AnalyticsCard, CardEmpty, CardLoading } from "../analytics-card";
import { KnownValue } from "@/analytics/components/known-value";
import { useAnalyticsPeriod } from "@/analytics/hooks/use-analytics-period";
import { useAnalyticsSources } from "@/analytics/hooks/use-analytics-source";
import { formatCount } from "@/analytics/utils/format";
import { perConversion } from "@/analytics/utils/kpis";

/** What one conversion costs, in messages and in wallets reached. */
export function EfficiencyCard() {
  const period = useAnalyticsPeriod();
  const { data, loading } = useAnalyticsSources(
    ["overview", "campaigns"],
    period
  );
  const conversions = data.overview?.kpis.onChainConversions.value ?? null;
  const reached = data.overview?.kpis.walletsReached.value ?? null;
  const sent = data.campaigns?.totals?.messagesSent ?? null;
  const perMessage = perConversion(sent, conversions);
  const perReached = perConversion(reached, conversions);

  return (
    <AnalyticsCard title="Efficiency" meta="Per on-chain conversion">
      {loading ? (
        <CardLoading />
      ) : conversions === null ? (
        <CardEmpty reason="Choose which on-chain events count as conversions, then this shows what each one costs." />
      ) : (
        <div className="an-eff">
          <div>
            <span>Messages per conversion</span>
            <b>
              <KnownValue text={formatCount(perMessage)} />
            </b>
            <span>
              {formatCount(sent)} sent · {formatCount(conversions)} conversions
            </span>
          </div>
          <div>
            <span>Wallets reached per conversion</span>
            <b>
              <KnownValue text={formatCount(perReached)} />
            </b>
            <span>
              Correlation within the window, not proof a message caused it
            </span>
          </div>
        </div>
      )}
    </AnalyticsCard>
  );
}
