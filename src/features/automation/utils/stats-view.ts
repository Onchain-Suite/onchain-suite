import type { AutomationReportTotals } from "../automation-report.service";
import { formatCount } from "./report-chart-format";
import type { EmailDomainSummary } from "@/audience";

/** A figure that is unknown is `null` (rendered as "-"), never 0. */
export const formatPercent = (value: number | null): string | null =>
  value === null ? null : `${value.toFixed(1)}%`;

/** Width (0-100) of a rate meter's bar; an unknown rate draws an empty bar. */
export const meterWidth = (value: number | null): number =>
  value === null ? 0 : Math.min(100, Math.max(0, value));

export interface StatTile {
  key: string;
  label: string;
  /** Null renders as unknown. */
  value: string | null;
  hint: string;
}

export interface RateMeterData {
  key: string;
  label: string;
  value: number | null;
  hint: string;
}

export interface DomainHintInput {
  isError: boolean;
  isPending: boolean;
  domains: EmailDomainSummary | undefined;
}

export const domainHint = ({
  isError,
  isPending,
  domains,
}: DomainHintInput): string => {
  if (isError) return "contact lookup unavailable";
  if (isPending) return "counting company domains…";
  if (!domains) return "not available";
  if (domains.withEmail === 0) return "no contacts have an email address";
  return `of ${formatCount(domains.withEmail)} emails on file`;
};

export const buildStatTiles = (
  totals: AutomationReportTotals,
  domains: EmailDomainSummary | undefined,
  hint: string
): StatTile[] => [
  {
    key: "captured",
    label: "Enrolments",
    value: formatCount(totals.captured),
    hint: `entries into any of ${formatCount(totals.totalCount)} automations`,
  },
  {
    key: "delivered",
    label: "Messages delivered",
    value: formatCount(totals.delivered),
    hint: `${formatCount(totals.opened)} opens · ${formatCount(totals.clicked)} clicks`,
  },
  {
    key: "domains",
    label: "Valid company domains",
    value: domains ? formatCount(domains.companyDomain) : null,
    hint,
  },
  {
    key: "completion",
    label: "Completion",
    value: formatPercent(totals.completionRate),
    hint: "enrolments that reached the end · last 30 days",
  },
];

export const buildRateMeters = (
  totals: AutomationReportTotals
): RateMeterData[] => [
  {
    key: "open",
    label: "Open rate",
    value: totals.openRate,
    hint: `${formatCount(totals.opened)} opens · ${formatCount(totals.delivered)} delivered`,
  },
  {
    key: "ctr",
    label: "Click-through rate",
    value: totals.clickRate,
    hint: `${formatCount(totals.clicked)} clicks · ${formatCount(totals.delivered)} delivered`,
  },
  {
    key: "running",
    label: "Still running",
    value: totals.runningPercent,
    hint: `${formatCount(totals.activeCount)} of ${formatCount(totals.totalCount)} automations active`,
  },
];
