import type { AutomationReportRow } from "../automation-report.service";
import {
  DEFAULT_CHART_LIMIT,
  ENGAGEMENT_LABEL_MAX,
} from "../constants/report-charts";
import { axisLabel, formatCount } from "./report-chart-format";

/** Share of emails on a company domain, 0 only when there are no emails. */
export const companyShare = (
  companyDomain: number,
  totalEmails: number
): number => (totalEmails > 0 ? (companyDomain / totalEmails) * 100 : 0);

export interface FunnelStage {
  stage: string;
  value: number;
}

export const buildFunnelData = (
  delivered: number,
  opened: number,
  clicked: number
): FunnelStage[] => [
  { stage: "Delivered", value: delivered },
  { stage: "Opened", value: opened },
  { stage: "Clicked", value: clicked },
];

export interface CapturedBar {
  name: string;
  captured: number;
}

export interface CapturedChartData {
  data: CapturedBar[];
  shownCount: number;
  restCount: number;
}

/**
 * Top automations by enrolments. The tail is folded into one "Other" bar
 * instead of truncating silently - a chart that stops at 8 of 30 automations
 * is a lie about the total.
 */
export const buildCapturedData = (
  rows: readonly AutomationReportRow[],
  limit = DEFAULT_CHART_LIMIT
): CapturedChartData => {
  const ranked = rows
    .filter((row) => row.captured > 0)
    .sort((a, b) => b.captured - a.captured);
  const shown = ranked.slice(0, limit);
  const rest = ranked.slice(limit);
  const restTotal = rest.reduce((acc, row) => acc + row.captured, 0);

  const data = shown.map((row) => ({
    name: axisLabel(row.name),
    captured: row.captured,
  }));
  if (restTotal > 0) {
    data.push({
      name: `Other (${formatCount(rest.length)})`,
      captured: restTotal,
    });
  }
  return { data, shownCount: shown.length, restCount: rest.length };
};

export interface EngagementBar {
  name: string;
  openRate: number;
  clickRate: number;
}

/** Open rate and CTR for automations that delivered mail and know both rates. */
export const buildEngagementData = (
  rows: readonly AutomationReportRow[],
  limit = DEFAULT_CHART_LIMIT
): EngagementBar[] =>
  rows
    .filter(
      (row) =>
        row.statsAvailable &&
        row.delivered > 0 &&
        row.openRate !== null &&
        row.clickRate !== null
    )
    .sort((a, b) => (b.openRate ?? 0) - (a.openRate ?? 0))
    .slice(0, limit)
    .map((row) => ({
      name: axisLabel(row.name, ENGAGEMENT_LABEL_MAX),
      openRate: Number((row.openRate ?? 0).toFixed(1)),
      clickRate: Number((row.clickRate ?? 0).toFixed(1)),
    }));
