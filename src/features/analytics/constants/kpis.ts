import type { OrgAnalyticsOverview } from "../contracts";

export type HeadlineKpiKey =
  keyof OrgAnalyticsOverview["kpis"] | "messagesSent";

export interface KpiSpec {
  key: HeadlineKpiKey;
  label: string;
  hint: string;
  /** Rates change in points, counts in percent. */
  kind: "count" | "rate";
}

/** The headline strip, in order. `messagesSent` comes from the campaigns source. */
export const HEADLINE_KPIS: KpiSpec[] = [
  {
    key: "walletsReached",
    label: "Wallets reached",
    hint: "Distinct wallets a message was delivered to.",
    kind: "count",
  },
  {
    key: "messagesSent",
    label: "Messages sent",
    hint: "Email and in-app push sends in the period.",
    kind: "count",
  },
  {
    key: "emailOpenRate",
    label: "Email open rate",
    hint: "Unique opens over emails delivered.",
    kind: "rate",
  },
  {
    key: "pushViewRate",
    label: "Push view rate",
    hint: "In-app pushes viewed over delivered.",
    kind: "rate",
  },
  {
    key: "activeWallets",
    label: "Active wallets",
    hint: "Wallets with on-chain or in-app activity in the period.",
    kind: "count",
  },
  {
    key: "onChainConversions",
    label: "On-chain conversions",
    hint: "Events you count as conversions. Empty until you choose them.",
    kind: "count",
  },
];
