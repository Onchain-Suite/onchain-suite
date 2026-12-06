"use client";

import {
  AnalyticsCard,
  CardEmpty,
  CardError,
  CardLoading,
} from "../analytics-card";
import { MetricChart } from "../metric-chart";
import { KnownValue } from "@/analytics/components/known-value";
import { useAnalyticsSource } from "@/analytics/hooks/use-analytics-source";
import { formatCount } from "@/analytics/utils/format";
import { num } from "@/analytics/utils/normalize-readers";
import { resolveMetric } from "@/analytics/utils/resolve-metric";

/** Contacts by value band (Estimated LTV percentiles): active, cooling, cold, highest value first. */
export function LifecycleCard() {
  const q = useAnalyticsSource("audience", "30d");
  const data = resolveMetric("lifecycle", { audience: q.data });
  const a = q.data;
  return (
    <AnalyticsCard
      title="Lifecycle"
      meta={
        typeof a?.total === "number"
          ? `${formatCount(a.total)} contacts, highest value first`
          : undefined
      }
      span={2}
      foot="Stages come from Estimated LTV, each contact's expected value to your project over the next 12 months: active is your top 10%, cooling the next 30%, cold the rest. Contacts without a measured value are not counted."
    >
      {q.isLoading ? (
        <CardLoading />
      ) : q.error ? (
        <CardError error={q.error as Error} />
      ) : data.emptyReason || !a ? (
        <CardEmpty reason={data.emptyReason ?? "No contacts yet."} />
      ) : (
        <>
          <div className="an-lc">
            <div>
              <b>
                <KnownValue text={formatCount(num(a.activeCount))} />
              </b>
              <span>active</span>
            </div>
            <div className="is-warn">
              <b>
                <KnownValue text={formatCount(num(a.coolingCount))} />
              </b>
              <span>cooling off</span>
            </div>
            <div className="is-cold">
              <b>
                <KnownValue text={formatCount(num(a.coldCount))} />
              </b>
              <span>gone cold</span>
            </div>
          </div>
          <MetricChart data={data} chart="hbar" className="h-[150px]" />
        </>
      )}
    </AnalyticsCard>
  );
}
