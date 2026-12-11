import type { ChartData, MetricId } from "../contracts";
import type { SourceData } from "../hooks/use-analytics-source";
import { empty } from "./metric-helpers";
import {
  cohortRetention,
  lifecycle,
  newContactsByWeek,
  reachability,
} from "./resolve-audience-metrics";
import {
  conversionsByEvent,
  engagementRates,
  messagesByChannel,
  pushFunnel,
  segmentEngagement,
} from "./resolve-engagement-metrics";
import { holdersByBalance, onchainActivity } from "./resolve-onchain-metrics";
import {
  conversionRateOverTime,
  conversionsOverTime,
  reachOverTime,
} from "./resolve-time-metrics";

/**
 * Turns endpoint responses into chart-ready data for one measure. Pure, so
 * every measure is unit-tested without rendering. When there is honestly
 * nothing to draw, `emptyReason` says why in a sentence a user can act on.
 */

type Resolver = (d: Partial<SourceData>) => ChartData;

/** The measures the app resolves itself; the rest come from the server. */
const RESOLVERS: Partial<Record<MetricId, Resolver>> = {
  reach_over_time: reachOverTime,
  conversions_over_time: conversionsOverTime,
  conversion_rate_over_time: conversionRateOverTime,
  messages_by_channel: messagesByChannel,
  engagement_rates: engagementRates,
  push_funnel: pushFunnel,
  segment_engagement: segmentEngagement,
  conversions_by_event: conversionsByEvent,
  new_contacts_by_week: newContactsByWeek,
  reachability,
  lifecycle,
  cohort_retention: cohortRetention,
  onchain_activity: onchainActivity,
  holders_by_balance: holdersByBalance,
};

export function resolveMetric(
  metric: MetricId,
  d: Partial<SourceData>
): ChartData {
  const resolve = RESOLVERS[metric] as Resolver | undefined;
  return resolve ? resolve(d) : empty("x", "count", "Unknown measure.");
}

export { retentionCurve } from "./metric-helpers";
