import type { CampaignAudienceEstimate } from "@/campaigns/campaigns.service";
import {
  type SendTab,
  SMART_SENDING_WINDOW_MAX_HOURS,
  SMART_SENDING_WINDOW_MIN_HOURS,
  type UtmFieldName,
} from "@/campaigns/constants/audience-step";
import type { List, Segment } from "@/campaigns/types";

/** A finite number, else null (unknown renders as unknown, never as 0). */
export const asCount = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

export const getEstimatedRecipientsValue = (
  estimate: CampaignAudienceEstimate
): number | null => {
  // Canonical field per POST /campaigns/{id}/audience/estimate, with legacy
  // fallbacks for older response shapes.
  if (typeof estimate.recipientCount === "number") {
    return estimate.recipientCount;
  }
  if (typeof estimate.estimatedRecipients === "number") {
    return estimate.estimatedRecipients;
  }
  if (typeof estimate.recipients === "number") {
    return estimate.recipients;
  }
  return null;
};

export interface OverviewReach {
  pushReachable?: unknown;
  withWallet?: unknown;
  total?: unknown;
  emailReachable?: unknown;
}

export interface EveryoneReachableInput {
  allSelected: boolean;
  isWalletChannel: boolean;
  estimateBreakdown: CampaignAudienceEstimate | null;
  computedPushReachable: number | null;
  computedEmailReachable: number | null;
  overview: OverviewReach | null | undefined;
  audienceTotal: number | null;
}

/**
 * "Everyone" is channel-aware: an email campaign reaches every email-reachable
 * contact; an in-app push reaches every connected wallet. When Everyone is the
 * active selection, the estimate is the real audience size.
 *
 * The backend estimate reads `emailReachable`, NOT `totalWallets`:
 * totalWallets is every contact in the selection including the wallet-only
 * ones, so the row said "Everyone with an email, 950" for an org whose 950
 * contacts all carry the synthetic @wallet.onchainsuite.local placeholder.
 * `emailReachable` is the count the send will produce.
 */
export const resolveEveryoneReachable = (
  input: EveryoneReachableInput
): number | null => {
  const { estimateBreakdown, overview } = input;
  const fromEstimate = input.allSelected
    ? input.isWalletChannel
      ? asCount(estimateBreakdown?.totalWallets)
      : asCount(estimateBreakdown?.emailReachable)
    : null;
  if (input.isWalletChannel) {
    return (
      fromEstimate ??
      input.computedPushReachable ??
      asCount(overview?.pushReachable) ??
      asCount(overview?.withWallet) ??
      asCount(overview?.total) ??
      input.audienceTotal
    );
  }
  return (
    fromEstimate ??
    input.computedEmailReachable ??
    asCount(overview?.emailReachable) ??
    asCount(overview?.total) ??
    input.audienceTotal
  );
};

/**
 * Prefer the server estimate once it lands for this selection, except when it
 * degenerates to 0 while the local figure is positive: that is the signature of
 * a failed/partial tag->profile expansion (resolveTags... can return empty and
 * swallow the error), not a genuinely empty audience. The instant local count
 * is the trustworthy one then.
 */
export const pickDisplayedEstimate = (
  serverEstimate: number | null,
  localEstimate: number
): number =>
  serverEstimate !== null && !(serverEstimate === 0 && localEstimate > 0)
    ? serverEstimate
    : localEstimate;

export type UtmValues = Partial<Record<UtmFieldName, string | undefined>>;

/**
 * The UTM object sent to the backend: only when tracking is on and at least one
 * value is set. Keys map to utm_source/medium/campaign/...
 */
export const buildUtmParams = (
  trackingParameters: boolean | undefined,
  values: UtmValues
): Record<string, string> | undefined => {
  if (!trackingParameters) return undefined;
  const out: Record<string, string> = {};
  const add = (key: string, value: string | undefined) => {
    const trimmed = (value ?? "").trim();
    if (trimmed.length > 0) out[key] = trimmed;
  };
  add("source", values.utmSource);
  add("medium", values.utmMedium);
  add("campaign", values.utmCampaign);
  add("term", values.utmTerm);
  add("content", values.utmContent);
  return Object.keys(out).length > 0 ? out : undefined;
};

/**
 * Blank / invalid becomes undefined, i.e. inherit the org window rather than
 * sending a value the backend would reject.
 */
export const parseWindowOverride = (
  draft: string | undefined
): number | undefined => {
  const trimmed = (draft ?? "").trim();
  if (trimmed.length === 0) return undefined;
  const parsed = Number(trimmed);
  return Number.isInteger(parsed) &&
    parsed >= SMART_SENDING_WINDOW_MIN_HOURS &&
    parsed <= SMART_SENDING_WINDOW_MAX_HOURS
    ? parsed
    : undefined;
};

interface IdentifiedItem {
  id: string;
}

export interface TabCountsInput {
  sendTab: SendTab;
  selectedAudiences: readonly string[];
  segments: readonly Segment[];
  lists: readonly List[];
  tags: readonly List[];
  contacts: readonly IdentifiedItem[];
}

export interface TabCounts {
  total: number;
  selected: number;
}

/** Per-tab totals so the footer can read "N of M selected" for the open tab. */
export const countTab = (input: TabCountsInput): TabCounts => {
  const { sendTab, selectedAudiences } = input;
  const items: readonly IdentifiedItem[] | null =
    sendTab === "segments"
      ? input.segments
      : sendTab === "lists"
        ? input.lists
        : sendTab === "tags"
          ? input.tags
          : sendTab === "contacts"
            ? input.contacts
            : null;
  if (items === null) return { total: 0, selected: 0 };
  return {
    total: items.length,
    selected: items.filter((item) => selectedAudiences.includes(item.id))
      .length,
  };
};
