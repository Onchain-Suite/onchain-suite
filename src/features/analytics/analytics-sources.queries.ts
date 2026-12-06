import { getSelectedOrganizationId } from "@/lib/utils";

import { analyticsKeys } from "./analytics.queries";
import type {
  AnalyticsPeriod,
  AudienceReport,
  EngagementBySegmentReport,
  HolderDistributionReport,
  OrgAnalyticsOverview,
  OrgAnalyticsTimeseries,
  OrgAttribution,
  OrgOnchainActivity,
  OrgPushDelivery,
  RetentionCohortsReport,
} from "./contracts";
import { orgAnalyticsService } from "./org-analytics.service";
import { type AudienceOverview, audienceService } from "@/audience";
import { type CampaignAnalyticsOverview, campaignsService } from "@/campaigns";

/**
 * Every endpoint the Analytics tabs read, as one registry, so a built-in card
 * and a saved chart that need the same numbers share a single cached request.
 */
export interface SourceData {
  overview: OrgAnalyticsOverview;
  timeseries: OrgAnalyticsTimeseries;
  push: OrgPushDelivery;
  onchain: OrgOnchainActivity;
  attribution: OrgAttribution;
  cohorts: RetentionCohortsReport;
  segments: EngagementBySegmentReport;
  holders: HolderDistributionReport;
  audienceReport: AudienceReport;
  campaigns: CampaignAnalyticsOverview;
  audience: AudienceOverview;
}

export type SourceId = keyof SourceData;

const DAYS: Record<AnalyticsPeriod, number> = { "7d": 7, "30d": 30, "90d": 90 };

type Fetcher<K extends SourceId> = (
  period: AnalyticsPeriod,
  signal?: AbortSignal
) => Promise<SourceData[K]>;

export const FETCHERS: { [K in SourceId]: Fetcher<K> } = {
  overview: (p, signal) => orgAnalyticsService.overview(p, { signal }),
  timeseries: (p, signal) =>
    orgAnalyticsService.timeseries(p, ["reach", "conversions"], { signal }),
  push: (p, signal) => orgAnalyticsService.pushDelivery(p, { signal }),
  onchain: (p, signal) => orgAnalyticsService.onchain(p, { signal }),
  attribution: (p, signal) =>
    orgAnalyticsService.attribution(p, 72, { signal }),
  cohorts: (_p, signal) => orgAnalyticsService.retentionCohorts(8, { signal }),
  segments: (_p, signal) => orgAnalyticsService.engagementBySegment({ signal }),
  holders: (_p, signal) => orgAnalyticsService.holderDistribution({ signal }),
  audienceReport: (_p, signal) =>
    orgAnalyticsService.audienceReport({ signal }),
  campaigns: (p) => campaignsService.getAnalyticsOverview(DAYS[p]),
  audience: () => audienceService.getOverview() as Promise<AudienceOverview>,
};

/** Sources that answer "over this period" and so refetch when it changes. */
const PERIODIC = new Set<SourceId>([
  "overview",
  "timeseries",
  "push",
  "onchain",
  "attribution",
  "campaigns",
]);

export const sourceQuery = <K extends SourceId>(
  id: K,
  period: AnalyticsPeriod
) => ({
  queryKey: analyticsKeys.source(
    id,
    PERIODIC.has(id) ? period : "all",
    getSelectedOrganizationId() ?? ""
  ),
  queryFn: ({ signal }: { signal?: AbortSignal }) =>
    FETCHERS[id](period, signal),
  // Aggregates move slowly; a minute of staleness saves a refetch per tab switch.
  staleTime: 60_000,
});
