import type { AxiosError, AxiosRequestConfig } from "axios";

import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId, isJsonObject } from "@/lib/utils";

import type {
  CampaignGoal,
  CampaignLiftResult,
  ConnectionSummary,
  CreateGoalPayload,
  GoalMeasurement,
  HumanEngagement,
  SendPreflight,
} from "./contracts";
import type { SmsContentResult } from "./sms/sms-content";
import type { Campaign, CampaignSendProgress } from "./types/campaign";
import { withApiErrorFields } from "./utils/launch-errors";
import type { PresendResult } from "@/presend";

export interface ListCampaignsParams {
  page?: number;
  limit?: number;
  status?: string;
}

export interface CampaignCalendarItem {
  id: string;
  name: string;
  status?: string;
  scheduledFor?: string;
  sentAt?: string;
  [key: string]: unknown;
}

/**
 * Canonical body of `PUT /campaigns/{id}/audience` - `{ profileIds,
 * segmentIds }`. Legacy `listIds` is accepted when reading a previously saved
 * selection but is never sent; the backend ignores it.
 */
export interface CampaignAudienceSelection {
  segmentIds: string[];
  /** Explicit profile/contact ids - backend requires the key to be an array. */
  profileIds?: string[];
  /**
   * Target every contact in the org, regardless of list/segment. When true the
   * backend ignores `profileIds`/`segmentIds` and resolves the full audience.
   * Sent (and echoed back by GET) only when set.
   */
  all?: boolean;
  /**
   * Withhold the campaign from contacts tagged `internal`/`team`.
   *
   * Always sent, never omitted when false: turning the exclusion back off has
   * to reach the server, and an omitted key would leave a stored `true` alone.
   * Absent on audiences saved before the flag existed, which read as false -
   * those campaigns have been mailing their internal contacts all along.
   */
  excludeInternal?: boolean;
  /** @deprecated Read-only fallback for audiences saved by older builds. */
  listIds?: string[];
}

export interface CampaignAudienceEstimate {
  recipients?: number;
  estimatedRecipients?: number;
  /** Canonical field per POST /campaigns/{id}/audience/estimate. */
  recipientCount?: number;
  excludedBySmartSending?: number;
  /**
   * Full "Don't send to" breakdown. The reason buckets are DISJOINT and
   * PARTITION the selection, so the arithmetic always closes:
   *
   *   totalWallets = emailReachable + noEmail + syntheticEmail + suppressed
   *                + invalidAddress + unsubscribed + pendingOptin
   *                + quarantined + excludedInternal
   *   recipientCount = max(0, emailReachable − messagedRecently)
   *
   * `excludedBySmartSending === messagedRecently`.
   *
   * `internal` and `excludedInternal` are DIFFERENT numbers and both are
   * needed: `internal` is how many of the selection carry the `internal`/`team`
   * tags, counted either way so the row can show a figure; `excludedInternal`
   * is how many are actually being withheld, which is 0 unless
   * `excludeInternal` is set. Only the second is part of the partition.
   *
   * `totalWallets` is the whole selection, including contacts with no email at
   * all; `emailReachable` is the one to show next to anything that says "with
   * an email".
   */
  totalWallets?: number;
  emailReachable?: number;
  noEmail?: number;
  syntheticEmail?: number;
  suppressed?: number;
  invalidAddress?: number;
  unsubscribed?: number;
  pendingOptin?: number;
  quarantined?: number;
  /** Internal/team contacts actually withheld; 0 unless `excludeInternal`. */
  excludedInternal?: number;
  /** The campaign's stored policy, echoed back so the row renders from it. */
  excludeInternal?: boolean;
  /** `noEmail + syntheticEmail`, kept for the single "no usable email" line. */
  missingEmail?: number;
  messagedRecently?: number;
  internal?: number;
  /**
   * How many reachable contacts the inactivity (sunset) filter WOULD drop -
   * contacts with no recorded engagement past the window. Shown as the
   * "Inactive" exclusion chip. Independent of whether it is applied.
   */
  sunsetExcluded?: number;
  /** Whether this campaign applies the inactivity filter (default true since 2026-11-22). */
  sunsetApplied?: boolean;
  /** The inactivity window in days, for the chip copy. */
  sunsetInactiveDays?: number;
  [key: string]: unknown;
}

export type PushPlacement =
  "modal" | "banner" | "slide-in" | "inline" | "mobile-push";
export type PushTrigger = "wallet-connect" | "page-view" | "manual";
export type PushFrequency =
  "once-per-wallet" | "once-per-session" | "every-time" | "until-dismissed";
export type PushDelivery = "wait-for-connect" | "only-now";
export type PushExpiresDays = 3 | 7 | 14 | 30;
export type PushMaxPerSession = 1 | 2 | 3;

/**
 * The campaign's full in-app push Message-step object (docs/backend.md,
 * 2026-08-12). Saved via `PUT /campaigns/{id}` as `pushContent` (stored under
 * `channelsContent.inapp`), hydrated on `GET /campaigns/{id}`, and consumed by
 * `POST /campaigns/{id}/send-inapp` - `placement`/`accent`/`dismissible` ride
 * the emitted PUSH payload, `delivery`/`expiresDays` shape the queue + TTL,
 * `trigger`/`frequency`/`maxPerSession` are honored client-side by the SDK.
 * Backend drops `expiresDays`/`maxPerSession` unless
 * `delivery === "wait-for-connect"` and `placement !== "mobile-push"`.
 */
export interface CampaignPushContent {
  title: string;
  body: string;
  ctaLabel?: string;
  ctaUrl?: string;
  placement?: PushPlacement;
  trigger?: PushTrigger;
  frequency?: PushFrequency;
  /** Accent color as `#RRGGBB`. */
  accent?: string;
  dismissible?: boolean;
  delivery?: PushDelivery;
  expiresDays?: PushExpiresDays;
  maxPerSession?: PushMaxPerSession;
}

export interface CampaignSendInAppResult {
  campaignRunId?: string;
  recipientCount?: number;
  deliveredNowCount?: number;
  skippedCount?: number;
  /** Echoes the persisted delivery mode used for this run. */
  delivery?: PushDelivery;
  /**
   * The campaign's status AFTER this call (docs/backend.md 2026-09-02). A real
   * send that reaches >=1 recipient flips it to `SENT`; a zero-recipient send is
   * a 200 with the status unchanged. Gate the "sent" UI on this / recipientCount,
   * never on a bare 200.
   */
  status?: string;
  /** ISO send time (event-derived); present once the campaign is `SENT`. */
  sentAt?: string | null;
  [key: string]: unknown;
}

/** Response of `POST /campaigns/:id/send-test`. */
export interface CampaignSendTestResult {
  success?: boolean;
  messageId?: string;
  renderedAt?: string;
  htmlLength?: number;
  textLength?: number;
}

/** Page query of `GET /campaigns/:id/activity`. */
export interface CampaignActivityParams {
  page?: number;
  limit?: number;
}

/** Response of `POST /campaigns/:id/send-discord`. */
export interface DiscordSendResult {
  ok: boolean;
  messageId: string | null;
  channelId: string;
  reason?: string;
  crossposted?: boolean | null;
  crosspostReason?: string;
}

/** `channelsContent.whatsapp`: a pre-approved template and its language. */
export interface WhatsappContent {
  templateName: string;
  languageCode: string;
}

/**
 * Generic per-channel send result (WhatsApp / X / Farcaster). The dispatch
 * returns `ok:false` + a `message`/`reason` rather than throwing for a missing
 * connection or content, so callers gate the "sent" UI on `ok`/`sent`, not a
 * bare 200.
 */
export interface CampaignChannelSendResult {
  ok?: boolean;
  sent?: number;
  failed?: number;
  reachable?: number;
  skipped?: number;
  recipients?: number;
  messageId?: string | null;
  reason?: string;
  message?: string;
  status?: string;
  [key: string]: unknown;
}

/**
 * Engagement analytics (docs/backend.md). Rates are percentages (2 dp);
 * open/click denominators use `delivered` when ACS delivery events exist,
 * falling back to `sent`.
 */
/**
 * `humanClicks`, `humanClickRate` and `opens` (the human-first block, backend
 * 2026-11-22) come from {@link HumanEngagement}; all optional, absent on
 * older data. Read them through `utils/human-engagement.ts`.
 */
export interface CampaignEmailFunnel extends HumanEngagement {
  sent?: number;
  delivered?: number;
  failed?: number;
  bounces?: number;
  complaints?: number;
  suppressed?: number;
  unsubscribes?: number;
  uniqueOpens?: number;
  totalClicks?: number;
  uniqueClicks?: number;
  deliveryRate?: number;
  /** Over everyone the campaign was sent to. */
  openRateOfAudience?: number;
  clickRateOfAudience?: number;
  /** Over what actually arrived - what every ESP reports for a finished send. */
  openRateOfDelivered?: number;
  clickRateOfDelivered?: number;
  /** @deprecated Computed over `sent`; the name never stated its denominator. */
  openRate?: number;
  /** @deprecated Computed over `sent`. */
  clickRate?: number;
  clickToOpenRate?: number;
  bounceRate?: number;
  unsubscribeRate?: number;
  [key: string]: unknown;
}

export interface CampaignInAppFunnel {
  sent?: number;
  delivered?: number;
  viewed?: number;
  clicked?: number;
  dismissed?: number;
  deliveryRate?: number;
  viewRate?: number;
  clickRate?: number;
  dismissRate?: number;
  [key: string]: unknown;
}

export interface CampaignAnalytics {
  campaignId?: string;
  email?: CampaignEmailFunnel;
  inapp?: CampaignInAppFunnel;
  totals?: { messagesSent?: number };
  [key: string]: unknown;
}

export interface CampaignAnalyticsOverview {
  rangeDays?: number;
  email?: CampaignEmailFunnel;
  inapp?: CampaignInAppFunnel;
  totals?: { messagesSent?: number };
  /** Shared monthly message allowance; limit/remaining are null on unlimited tiers. */
  allowance?: {
    limitKey?: string;
    limit?: number | null;
    used?: number;
    remaining?: number | null;
    /** ISO timestamp when the monthly allowance next resets. Omitted on PAYG. */
    resetsAt?: string;
    /**
     * PAYG fields - present only when the org is pay-as-you-go. On PAYG there is
     * no monthly allowance (`limit` is null because the tier is nominally
     * unlimited); the real ceiling is the prepaid wallet, so the card shows the
     * balance and how many emails/in-app pushes it buys instead of "Unlimited".
     */
    payg?: boolean;
    /** Current prepaid balance in micro-USD (1e6 µ$ = $1). */
    walletMicroUsd?: number;
    /** Price per email / in-app push in micro-USD. */
    emailUnitMicroUsd?: number;
    inAppUnitMicroUsd?: number;
    /** How many more emails / in-app pushes the current balance can fund (shared wallet). */
    emailCapacity?: number;
    inAppCapacity?: number;
  };
  [key: string]: unknown;
}

/** One day of the org-wide campaign series (GET /campaigns/analytics/time-series). */
export interface CampaignTimeSeriesPoint {
  /** UTC day, `YYYY-MM-DD`. */
  date: string;
  /** Distinct recipients queued/sent that day. */
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
}

export type CampaignAnalyticsPeriod = "7days" | "30days" | "90days";

export interface CampaignTimeSeriesResponse {
  period: string;
  days: number;
  series: CampaignTimeSeriesPoint[];
}

/** One campaign's row in the analytics summary (GET /campaigns/analytics/summary). */
export interface CampaignSummaryRow {
  id: string;
  name: string;
  status: string;
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  /** Opened / delivered, 0-100 (2 dp). */
  openRate: number;
  /** Clicked / delivered, 0-100 (2 dp). */
  clickRate: number;
}

export interface CampaignSummaryTotals {
  campaigns: number;
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  openRate: number;
  clickRate: number;
}

/** Completion vs still-running, measured over LAUNCHED campaigns (DRAFT/ARCHIVED excluded). */
export interface CampaignStatusSplit {
  launched: number;
  completed: number;
  running: number;
  /** completed / launched, 0-100 (2 dp). */
  completionRate: number;
  /** running / launched, 0-100 (2 dp). */
  runningRate: number;
}

export interface CampaignAnalyticsSummary {
  rows: CampaignSummaryRow[];
  totals: CampaignSummaryTotals;
  status: CampaignStatusSplit;
}

export interface CampaignTrackingSettings {
  smartSending: boolean;
  trackingParameters: boolean;
  /**
   * Optional per-campaign override of the Smart Sending suppression window
   * (integer 1–168). Omitted → the org setting applies
   * (`PUT /organization/settings/smart-sending`), then the platform 10h
   * default. Same resolution at send time and in the recipient estimate.
   */
  smartSendingWindowHours?: number;
  /**
   * Send to unengaged contacts too (backend `modules/sunset`, 2026-11-22).
   * Sunset is ON by default: contacts with no engagement in 180 days, or 11
   * delivered sends in a row without one, are skipped. `true` turns that off.
   * Send it on EVERY save: the backend treats an omitted key as `false`, so a
   * PUT without it silently switches an opted-out campaign back on.
   */
  sendToUnengaged?: boolean;
  /**
   * Read-only on `GET /campaigns/:id/tracking`: the effective sunset switch
   * (`!sendToUnengaged`). The PUT DTO never declared it, so writing it does
   * nothing.
   */
  applySunset?: boolean;
  /**
   * Campaign-authored UTM values. Since 2026-08-02 `trackingParameters: true`
   * already applies product defaults (`utm_source=onchainsuite`,
   * `utm_medium=email`, `utm_campaign=<id>`); anything here overrides them.
   */
  utm?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface CampaignContentMetadata {
  subject: string;
  previewText?: string;
  /**
   * DELIBERATE override of the sender display name. Empty means "inherit from
   * the linked identity", which is the default - so correcting a name in
   * Settings fixes every campaign that did not deliberately override it.
   * Sending a value here opts this campaign out of that.
   */
  senderName: string;
  senderEmail: string;
  replyToEmail?: string;
  /** Which verified identity this campaign sends as. Preferred over senderEmail. */
  senderIdentityId?: string | null;
  /** True when senderName is the identity's, not a per-campaign override. */
  senderNameInherited?: boolean;
  [key: string]: unknown;
}

export interface CampaignScheduleSettings {
  sendOption: "now" | "schedule";
  scheduleDate?: string;
  scheduleTime?: string;
  timezone?: string;
  [key: string]: unknown;
}

export interface CampaignValidateResult {
  valid: boolean;
  errors?: unknown[];
  /** Pre-send warns (`{ code, message, fix }`). They never make it invalid. */
  warnings?: unknown[];
  /** Full pre-send result. `mode: "legacy"` when the backend flag is off. */
  presend?: PresendResult;
  [key: string]: unknown;
}

export interface CampaignEditorSession {
  editorUrl?: string;
  token?: string;
  expiresAt?: string;
  [key: string]: unknown;
}

export interface CampaignEditorContent {
  html?: string;
  json?: unknown;
  textVersion?: string;
  text?: string;
  assets?: unknown;
  /** In-app push variant; `null` clears it (POST /campaigns/{id}/editor/saved). */
  push?: CampaignPushContent | null;
  [key: string]: unknown;
}

export interface CampaignRenderRequest extends CampaignEditorContent {
  subject?: string;
  previewText?: string;
  senderName?: string;
  senderEmail?: string;
  replyToEmail?: string;
  to?: string;
  recipient?: unknown;
  contact?: unknown;
  audience?: unknown;
}

export interface CampaignRenderResponse extends CampaignEditorContent {
  id?: string;
  subject?: string;
  previewText?: string;
  senderName?: string;
  senderEmail?: string;
  replyToEmail?: string;
  missingFields?: string[];
  warnings?: string[];
  source?: {
    campaignId?: string;
    templateId?: string;
    renderedAt?: string;
    recipient?: unknown;
    [key: string]: unknown;
  };
}

export interface CampaignTypeItem {
  id: string;
  label?: string;
  [key: string]: unknown;
}

const pickOrgId = (orgId?: string) =>
  orgId ?? getSelectedOrganizationId() ?? null;

const extractData = <T>(payload: unknown): T => {
  if (isJsonObject(payload) && "data" in payload) {
    return payload.data as T;
  }
  return payload as T;
};

const request = async <T>(
  config: AxiosRequestConfig,
  orgId?: string
): Promise<T> => {
  const resolvedOrgId = pickOrgId(orgId);
  const headers = {
    ...(config.headers ?? {}),
    ...(resolvedOrgId ? { "x-org-id": resolvedOrgId } : {}),
    "x-onchain-silent-error": "1",
  };

  try {
    const res = await apiClient.request<T>({ ...config, headers });
    return extractData<T>(res.data);
  } catch (e) {
    const err = e as AxiosError<unknown>;
    const status = err.response?.status;
    const data = err.response?.data;
    const nestedError =
      isJsonObject(data) && isJsonObject(data.error) ? data.error : undefined;
    const message = isJsonObject(nestedError)
      ? nestedError.message
      : isJsonObject(data)
        ? data.message
        : (err.message ?? "Campaigns request failed");
    // Carry the structured fields through. Flattening to a string lost the
    // error code, so callers could not tell SENDER_NOT_VERIFIED (actionable -
    // send them to domain verification) from any other launch failure.
    throw withApiErrorFields(
      new Error(
        status ? `[HTTP ${status}] ${String(message)}` : String(message),
        { cause: e }
      ),
      {
        code: isJsonObject(nestedError)
          ? typeof nestedError.code === "string"
            ? nestedError.code
            : undefined
          : undefined,
        details: isJsonObject(nestedError) ? nestedError.details : undefined,
      }
    );
  }
};

/**
 * A GET on a collection that 404s means the resource doesn't exist yet for this
 * org (a brand-new / empty workspace), not that the request failed. The list
 * callers treat that as "no data" (empty list) so the UI shows the empty state
 * - "No campaigns yet" - rather than an error banner. Real failures (5xx,
 * network, auth) keep their thrown error so the error state still surfaces them;
 * we never mask a genuine backend outage as "nothing here".
 */
const isNoDataError = (error: unknown): boolean => {
  const cause = (error as { cause?: unknown } | null)?.cause;
  return (cause as AxiosError | undefined)?.response?.status === 404;
};

const campaignTypes = new Set<Campaign["type"]>([
  "email-blast",
  "smart-sending",
  "newsletter",
  "promotional",
  "announcement",
  "automation",
]);
const campaignStatuses = new Set<Campaign["status"]>([
  "draft",
  "scheduled",
  "sending",
  "sent",
  "paused",
  "failed",
]);

const isCampaignType = (value: unknown): value is Campaign["type"] =>
  typeof value === "string" && campaignTypes.has(value as Campaign["type"]);

const isCampaignStatus = (value: unknown): value is Campaign["status"] =>
  typeof value === "string" &&
  campaignStatuses.has(value as Campaign["status"]);

const apiCampaignTypeFromUi: Record<Campaign["type"], string> = {
  "email-blast": "EMAIL_BLAST",
  "smart-sending": "SMART_SENDING",
  newsletter: "NEWSLETTER",
  promotional: "PROMOTIONAL",
  announcement: "ANNOUNCEMENT",
  automation: "AUTOMATION",
};

const uiCampaignTypeFromApi: Record<string, Campaign["type"]> =
  Object.fromEntries(
    Object.entries(apiCampaignTypeFromUi).map(([ui, api]) => [
      api,
      ui as Campaign["type"],
    ])
  ) as Record<string, Campaign["type"]>;

const apiCampaignStatusFromUi: Record<Campaign["status"], string> = {
  draft: "DRAFT",
  scheduled: "SCHEDULED",
  sending: "SENDING",
  sent: "SENT",
  paused: "PAUSED",
  failed: "FAILED",
};

const uiCampaignStatusFromApi: Record<string, Campaign["status"]> =
  Object.fromEntries(
    Object.entries(apiCampaignStatusFromUi).map(([ui, api]) => [
      api,
      ui as Campaign["status"],
    ])
  ) as Record<string, Campaign["status"]>;

const normalizeApiEnumKey = (value: string) =>
  value.trim().toUpperCase().replaceAll("-", "_");

const toUiCampaignType = (value: unknown): Campaign["type"] | undefined => {
  if (isCampaignType(value)) return value;
  if (typeof value !== "string") return undefined;
  return uiCampaignTypeFromApi[normalizeApiEnumKey(value)];
};

const toUiCampaignStatus = (value: unknown): Campaign["status"] | undefined => {
  if (isCampaignStatus(value)) return value;
  if (typeof value !== "string") return undefined;
  return uiCampaignStatusFromApi[normalizeApiEnumKey(value)];
};

const toApiCampaignType = (value: unknown): string | undefined => {
  if (typeof value !== "string") return undefined;
  if (isCampaignType(value)) return apiCampaignTypeFromUi[value];
  const normalized = normalizeApiEnumKey(value);
  return uiCampaignTypeFromApi[normalized] ? normalized : undefined;
};

const toApiCampaignStatus = (value: unknown): string | undefined => {
  if (typeof value !== "string") return undefined;
  if (isCampaignStatus(value)) return apiCampaignStatusFromUi[value];
  const normalized = normalizeApiEnumKey(value);
  return uiCampaignStatusFromApi[normalized] ? normalized : undefined;
};

const extractList = (payload: unknown): unknown[] => {
  const root =
    isJsonObject(payload) && "data" in payload
      ? (payload.data ?? payload)
      : payload;
  if (Array.isArray(root)) return root;
  if (isJsonObject(root) && Array.isArray(root.items)) return root.items;
  if (isJsonObject(root) && Array.isArray(root.data)) return root.data;
  return [];
};

const toFiniteNumber = (value: unknown): number | undefined => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
};

/**
 * Recipient count for a campaign row - never NaN.
 *
 * The backend's `recipients` field is untyped (`recipients?: any` per
 * docs/backend.md `POST /campaigns`) and may be a count, a numeric string, an
 * explicit selection (`{ wallets: [...] }` / an array), or absent. Coercing it
 * with `Number(...)` produced NaN for object shapes, which rendered as "NaN"
 * in the Recipients column. Resolution order:
 *  1. numeric `recipients` / `recipientCount` / `totalRecipients` /
 *     `audienceCount` on the row,
 *  2. the length of an explicit recipients selection,
 *  3. for sent campaigns, the analytics sent count when the row already
 *     embeds it (no extra per-row fetches),
 *  4. otherwise `undefined` - the UI renders an em dash.
 */
const toRecipientCount = (
  obj: Record<string, unknown>,
  status: Campaign["status"]
): number | undefined => {
  const direct =
    toFiniteNumber(obj.recipients) ??
    toFiniteNumber(obj.recipientCount) ??
    toFiniteNumber(obj.totalRecipients) ??
    toFiniteNumber(obj.audienceCount);
  if (direct !== undefined) return direct;

  if (Array.isArray(obj.recipients)) return obj.recipients.length;
  if (isJsonObject(obj.recipients) && Array.isArray(obj.recipients.wallets)) {
    return obj.recipients.wallets.length;
  }

  if (status === "sent" && isJsonObject(obj.analytics)) {
    const email = isJsonObject(obj.analytics.email)
      ? obj.analytics.email
      : undefined;
    const totals = isJsonObject(obj.analytics.totals)
      ? obj.analytics.totals
      : undefined;
    const sent =
      (email ? toFiniteNumber(email.sent) : undefined) ??
      (totals ? toFiniteNumber(totals.messagesSent) : undefined);
    if (sent !== undefined) return sent;
  }

  return undefined;
};

/**
 * Human-readable audience labels (tags / lists / segments) for the list's
 * Recipients column, pulled from whatever shape the row carries - no extra
 * per-row fetches. Unknown shapes just yield an empty list (count fallback).
 */
const toAudienceLabels = (obj: Record<string, unknown>): string[] => {
  const labels: string[] = [];
  const push = (value: unknown) => {
    if (typeof value === "string" && value.trim().length > 0) {
      labels.push(value.trim());
    } else if (isJsonObject(value)) {
      const name = value.name ?? value.label ?? value.title;
      if (typeof name === "string" && name.trim().length > 0) {
        labels.push(name.trim());
      }
    }
  };
  const pushAll = (value: unknown) => {
    if (Array.isArray(value)) value.forEach(push);
  };

  // "Send to everyone" campaigns carry no segment/list/tag names, so they'd
  // otherwise show blank. When the row signals an all-audience target, show a
  // single clear "All contacts" label instead. (Backend must expose one of
  // these flags on the campaign list row - see docs/campaigns-data-and-suppression.md.)
  const rec = isJsonObject(obj.recipients) ? obj.recipients : undefined;
  const lower = (v: unknown) => (typeof v === "string" ? v.toLowerCase() : "");
  const isAllAudience =
    obj.all === true ||
    obj.allContacts === true ||
    obj.audienceAll === true ||
    lower(obj.audienceType) === "all" ||
    rec?.all === true ||
    lower(rec?.type) === "all";
  if (isAllAudience) return ["All contacts"];

  pushAll(obj.audience);
  pushAll(obj.tags);
  pushAll(obj.tagNames);
  pushAll(obj.lists);
  pushAll(obj.listNames);
  pushAll(obj.segments);
  pushAll(obj.segmentNames);
  if (isJsonObject(obj.recipients)) {
    pushAll(obj.recipients.tags);
    pushAll(obj.recipients.lists);
    pushAll(obj.recipients.segments);
  }

  return [...new Set(labels)];
};

const toCampaign = (raw: unknown): Campaign => {
  const obj = isJsonObject(raw) ? raw : {};
  const createdAt = obj.createdAt
    ? new Date(String(obj.createdAt))
    : new Date();
  const scheduledFor = obj.scheduledFor
    ? new Date(String(obj.scheduledFor))
    : undefined;
  const sentAt = obj.sentAt ? new Date(String(obj.sentAt)) : undefined;
  const type = toUiCampaignType(obj.type) ?? "email-blast";
  const status = toUiCampaignStatus(obj.status) ?? "draft";

  return {
    id: String(obj.id ?? ""),
    name: String(obj.name ?? obj.title ?? "Untitled"),
    type,
    status,
    subject: String(obj.subject ?? ""),
    audience: toAudienceLabels(obj),
    recipients: toRecipientCount(obj, status),
    delivered: toFiniteNumber(obj.delivered),
    // Rates are already percentages; map every variant the row may carry. The
    // deprecated openRate/clickRate are aliases of the of-audience pair, so fall
    // back to them for the of-audience fields.
    openRateOfAudience:
      toFiniteNumber(obj.openRateOfAudience) ?? toFiniteNumber(obj.openRate),
    clickRateOfAudience:
      toFiniteNumber(obj.clickRateOfAudience) ?? toFiniteNumber(obj.clickRate),
    openRateOfDelivered: toFiniteNumber(obj.openRateOfDelivered),
    clickRateOfDelivered: toFiniteNumber(obj.clickRateOfDelivered),
    ratesSettling: obj.ratesSettling === true,
    ratesSettleAt:
      typeof obj.ratesSettleAt === "string" ? obj.ratesSettleAt : undefined,
    sendProgress: toSendProgress(obj.sendProgress),
    opens: toFiniteNumber(obj.opens),
    // `clicks` is now unique clickers; `totalClicks` is event volume.
    clicks: toFiniteNumber(obj.clicks),
    totalClicks: toFiniteNumber(obj.totalClicks),
    openRate: obj.openRate !== undefined ? Number(obj.openRate) : undefined,
    clickRate: obj.clickRate !== undefined ? Number(obj.clickRate) : undefined,
    channelsUsed: Array.isArray(obj.channelsUsed)
      ? obj.channelsUsed.map(String)
      : undefined,
    // Preserve the raw per-channel content so the wizard can hydrate the in-app
    // push composer (`channelsContent.inapp`) on reopen - the normalized fields
    // above don't carry it.
    channelsContent: isJsonObject(obj.channelsContent)
      ? obj.channelsContent
      : undefined,
    createdAt,
    scheduledFor,
    sentAt,
  };
};

export const campaignsService = {
  listCampaigns(params?: ListCampaignsParams, orgId?: string) {
    return request<unknown>({ method: "GET", url: "/campaigns", params }, orgId)
      .then((d) => extractList(d).map(toCampaign))
      .catch((e) => {
        if (isNoDataError(e)) return [] as Campaign[];
        throw e;
      });
  },

  createCampaign(body: Record<string, unknown>, orgId?: string) {
    const nextBody: Record<string, unknown> = { ...body };
    if ("type" in nextBody) {
      const mappedType = toApiCampaignType(nextBody.type);
      if (mappedType) nextBody.type = mappedType;
    }
    if ("status" in nextBody) {
      const mappedStatus = toApiCampaignStatus(nextBody.status);
      if (mappedStatus) nextBody.status = mappedStatus;
    }
    return request<unknown>(
      { method: "POST", url: "/campaigns", data: nextBody },
      orgId
    ).then(toCampaign);
  },

  getCampaign(id: string, orgId?: string) {
    return request<unknown>(
      { method: "GET", url: `/campaigns/${id}` },
      orgId
    ).then(toCampaign);
  },

  /** A campaign's conversion goals ([] for a new/empty campaign). */
  getGoals(campaignId: string, orgId?: string) {
    return request<CampaignGoal[]>(
      { method: "GET", url: `/campaigns/${campaignId}/goals` },
      orgId
    )
      .then((goals) => (Array.isArray(goals) ? goals : []))
      .catch((e) => {
        if (isNoDataError(e)) return [] as CampaignGoal[];
        throw e;
      });
  },

  createGoal(campaignId: string, body: CreateGoalPayload, orgId?: string) {
    return request<CampaignGoal>(
      { method: "POST", url: `/campaigns/${campaignId}/goals`, data: body },
      orgId
    );
  },

  updateGoal(
    campaignId: string,
    goalId: string,
    body: Partial<CreateGoalPayload>,
    orgId?: string
  ) {
    return request<CampaignGoal>(
      {
        method: "PUT",
        url: `/campaigns/${campaignId}/goals/${goalId}`,
        data: body,
      },
      orgId
    );
  },

  deleteGoal(campaignId: string, goalId: string, orgId?: string) {
    return request<{ deleted: boolean }>(
      { method: "DELETE", url: `/campaigns/${campaignId}/goals/${goalId}` },
      orgId
    );
  },

  /**
   * Set the campaign's single conversion goal: update the existing one in place
   * if there is one, otherwise create it. A `null` payload clears the goal (the
   * "No goal" choice). Keeps one goal per campaign, which is what the wizard
   * picker expresses.
   */
  async setGoal(
    campaignId: string,
    body: CreateGoalPayload | null,
    orgId?: string
  ) {
    const existing = await this.getGoals(campaignId, orgId);
    if (!body) {
      await Promise.all(
        existing.map((g) => this.deleteGoal(campaignId, g.id, orgId))
      );
      return null;
    }
    const [first, ...rest] = existing;
    // Collapse any accidental extras to a single goal.
    await Promise.all(
      rest.map((g) => this.deleteGoal(campaignId, g.id, orgId))
    );
    return first
      ? this.updateGoal(campaignId, first.id, body, orgId)
      : this.createGoal(campaignId, body, orgId);
  },

  measureGoal(campaignId: string, goalId: string, orgId?: string) {
    return request<GoalMeasurement>(
      {
        method: "GET",
        url: `/campaigns/${campaignId}/goals/${goalId}/measure`,
      },
      orgId
    );
  },

  /**
   * `GET /campaigns/{id}/lift` - the treated-vs-held conversion lift. Returns an
   * explicit no-goal / no-holdout state so the LiftRow can say why lift is
   * unavailable rather than rendering an empty result.
   */
  getCampaignLift(campaignId: string, orgId?: string) {
    return request<CampaignLiftResult>(
      { method: "GET", url: `/campaigns/${campaignId}/lift` },
      orgId
    );
  },

  updateCampaign(id: string, body: Record<string, unknown>, orgId?: string) {
    const nextBody: Record<string, unknown> = { ...body };
    if ("type" in nextBody) {
      const mappedType = toApiCampaignType(nextBody.type);
      if (mappedType) nextBody.type = mappedType;
    }
    if ("status" in nextBody) {
      const mappedStatus = toApiCampaignStatus(nextBody.status);
      if (mappedStatus) nextBody.status = mappedStatus;
    }
    return request<unknown>(
      { method: "PUT", url: `/campaigns/${id}`, data: nextBody },
      orgId
    ).then(toCampaign);
  },

  autosaveCampaign(id: string, body: Record<string, unknown>, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "POST", url: `/campaigns/${id}/autosave`, data: body },
      orgId
    );
  },

  setAudience(id: string, body: CampaignAudienceSelection, orgId?: string) {
    // Canonical body is { profileIds, segmentIds } - both keys must be
    // present as arrays. There is no `listIds` in the contract; sending one
    // is ignored, which is how contact selections used to vanish. `all: true`
    // (send to every contact) is sent only when set, alongside the empty id
    // arrays the contract still requires.
    const payload: {
      segmentIds: string[];
      profileIds: string[];
      all?: boolean;
      excludeInternal: boolean;
    } = {
      segmentIds: Array.isArray(body.segmentIds) ? body.segmentIds : [],
      profileIds: Array.isArray(body.profileIds) ? body.profileIds : [],
      // Sent unconditionally, unlike `all`: this one has an off state that
      // must be writable.
      excludeInternal: body.excludeInternal === true,
    };
    if (body.all) payload.all = true;
    return request<{ success?: boolean }>(
      { method: "PUT", url: `/campaigns/${id}/audience`, data: payload },
      orgId
    );
  },

  getAudience(id: string, orgId?: string) {
    return request<CampaignAudienceSelection>(
      { method: "GET", url: `/campaigns/${id}/audience` },
      orgId
    );
  },

  estimateAudience(id: string, orgId?: string) {
    return request<CampaignAudienceEstimate>(
      { method: "POST", url: `/campaigns/${id}/audience/estimate` },
      orgId
    );
  },

  updateTracking(id: string, body: CampaignTrackingSettings, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "PUT", url: `/campaigns/${id}/tracking`, data: body },
      orgId
    );
  },

  getTracking(id: string, orgId?: string) {
    return request<CampaignTrackingSettings>(
      { method: "GET", url: `/campaigns/${id}/tracking` },
      orgId
    );
  },

  updateContent(id: string, body: CampaignContentMetadata, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "PUT", url: `/campaigns/${id}/content`, data: body },
      orgId
    );
  },

  getContent(id: string, orgId?: string) {
    return request<CampaignContentMetadata>(
      { method: "GET", url: `/campaigns/${id}/content` },
      orgId
    );
  },

  setTemplate(id: string, body: { templateId: string }, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "PUT", url: `/campaigns/${id}/template`, data: body },
      orgId
    );
  },

  getEditorSession(id: string, orgId?: string) {
    return request<CampaignEditorSession>(
      { method: "GET", url: `/campaigns/${id}/editor-session` },
      orgId
    );
  },

  editorSaved(id: string, body: CampaignEditorContent, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "POST", url: `/campaigns/${id}/editor/saved`, data: body },
      orgId
    );
  },

  getEditorContent(id: string, orgId?: string) {
    return request<CampaignEditorContent>(
      { method: "GET", url: `/campaigns/${id}/editor/content` },
      orgId
    );
  },

  getEmailContent(id: string, orgId?: string) {
    return request<CampaignRenderResponse>(
      { method: "GET", url: `/campaigns/${id}/email` },
      orgId
    );
  },

  saveEmailContent(id: string, body: CampaignRenderRequest, orgId?: string) {
    return request<CampaignRenderResponse & { success?: boolean }>(
      { method: "PUT", url: `/campaigns/${id}/email`, data: body },
      orgId
    );
  },

  preview(id: string, body?: CampaignRenderRequest, orgId?: string) {
    return request<CampaignRenderResponse>(
      { method: "POST", url: `/campaigns/${id}/preview`, data: body },
      orgId
    );
  },

  sendTest(
    id: string,
    body: CampaignRenderRequest & { to: string },
    orgId?: string
  ) {
    return request<CampaignSendTestResult>(
      { method: "POST", url: `/campaigns/${id}/send-test`, data: body },
      orgId
    );
  },

  updateSchedule(id: string, body: CampaignScheduleSettings, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "PUT", url: `/campaigns/${id}/schedule`, data: body },
      orgId
    );
  },

  getSchedule(id: string, orgId?: string) {
    return request<CampaignScheduleSettings>(
      { method: "GET", url: `/campaigns/${id}/schedule` },
      orgId
    );
  },

  validateCampaign(id: string, orgId?: string) {
    return request<CampaignValidateResult>(
      { method: "POST", url: `/campaigns/${id}/validate` },
      orgId
    );
  },

  duplicateCampaign(id: string, orgId?: string) {
    return request<unknown>(
      { method: "POST", url: `/campaigns/${id}/duplicate` },
      orgId
    ).then(toCampaign);
  },

  deleteCampaign(id: string, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "DELETE", url: `/campaigns/${id}` },
      orgId
    );
  },

  cancelCampaign(id: string, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "POST", url: `/campaigns/${id}/cancel` },
      orgId
    );
  },

  getEvents(id: string, orgId?: string) {
    return request<unknown>(
      { method: "GET", url: `/campaigns/${id}/events` },
      orgId
    ).then((d) => extractList(d));
  },

  /**
   * Per-recipient engagement activity for THIS campaign - the "Recent activity"
   * feed (who opened/clicked/unsubscribed/bounced). Distinct from getEvents,
   * which is the campaign lifecycle timeline. BACKEND: needs a read endpoint
   * `GET /campaigns/{id}/activity?page=&limit=` returning
   * `{ data: [{ contact: { walletAddress?, ens?, email? }, type:
   * "opened"|"clicked"|"unsubscribed"|"bounced", channel, at }], meta }`.
   * Swallows errors (returns []) so the feed shows an empty state until it
   * ships rather than surfacing a 404.
   */
  getActivity(id: string, params?: CampaignActivityParams, orgId?: string) {
    return request<unknown>(
      { method: "GET", url: `/campaigns/${id}/activity`, params },
      orgId
    )
      .then((d) => extractList(d))
      .catch(() => [] as unknown[]);
  },

  /**
   * `GET /campaigns/:id/send-preflight` - who will actually be mailed after
   * suppression and sunset, with the sunset share broken out.
   */
  getSendPreflight(id: string, orgId?: string) {
    return request<SendPreflight>(
      { method: "GET", url: `/campaigns/${id}/send-preflight` },
      orgId
    );
  },

  /**
   * Run the pre-send checks without launching. Always the full rule set,
   * whatever the backend flag; renders the campaign once, so it can take a
   * second or two on a cold DNS cache.
   */
  getPresendCheck(id: string, orgId?: string) {
    return request<PresendResult>(
      { method: "GET", url: `/campaigns/${id}/presend-check` },
      orgId
    );
  },

  /**
   * Launch now, or queue at the saved schedule. `acknowledgedWarnings` must
   * list EVERY current pre-send warn code; otherwise the backend answers 409
   * PRESEND_ACK_REQUIRED (and 422 VALIDATION_FAILED with `checks` on a block).
   * Omitted when nothing was acknowledged, so an older backend sees the same
   * body-less request it always did.
   */
  launchCampaign(id: string, orgId?: string, acknowledgedWarnings?: string[]) {
    return request<{ success?: boolean }>(
      {
        method: "POST",
        url: `/campaigns/${id}/launch`,
        ...(acknowledgedWarnings ? { data: { acknowledgedWarnings } } : {}),
      },
      orgId
    );
  },

  /**
   * Ensure the campaign has its delivery channel enabled - the launch
   * validator rejects campaigns with an empty `channelsUsed` ("At least one
   * channel is required"). `PUT /campaigns/{id}/channels` is documented for
   * smart-campaign channels (inapp/telegram/discord/x), so if it rejects a
   * value (e.g. "email"), fall back to the campaign-update path.
   */
  async ensureChannels(id: string, channelsUsed: string[], orgId?: string) {
    try {
      await request<unknown>(
        {
          method: "PUT",
          url: `/campaigns/${id}/channels`,
          data: { channelsUsed },
        },
        orgId
      );
    } catch {
      await request<unknown>(
        { method: "PUT", url: `/campaigns/${id}`, data: { channelsUsed } },
        orgId
      );
    }
  },

  /**
   * Save the campaign's in-app push variant (title/body/CTA). Stored under
   * `channelsContent.inapp` and auto-enables the INAPP channel; consumed by
   * sendInAppPush (docs/backend.md, PUT /campaigns/{id}).
   */
  setPushContent(id: string, push: CampaignPushContent, orgId?: string) {
    return request<unknown>(
      { method: "PUT", url: `/campaigns/${id}`, data: { pushContent: push } },
      orgId
    );
  },

  /**
   * Send the campaign's in-app push to its wallet-reachable audience
   * (docs/backend.md, POST /campaigns/{id}/send-inapp). Content precedence:
   * body overrides → saved `channelsContent.inapp` → the linked in-app
   * template. Immediate fan-out - there is no scheduled push send.
   */
  sendInAppPush(
    id: string,
    overrides?: Partial<CampaignPushContent>,
    orgId?: string
  ) {
    return request<CampaignSendInAppResult>(
      {
        method: "POST",
        url: `/campaigns/${id}/send-inapp`,
        data: overrides ?? {},
      },
      orgId
    );
  },

  /**
   * Save the campaign's Telegram text. Stored under `channelsContent.telegram`
   * (PUT /campaigns/{id}/channels/telegram/content); sent as DMs via dm-send.
   */
  setTelegramContent(id: string, data: object, orgId?: string) {
    return request<unknown>(
      {
        method: "PUT",
        url: `/campaigns/${id}/channels/telegram/content`,
        data,
      },
      orgId
    );
  },

  /**
   * Save the campaign's Discord broadcast (message + target channel id). Stored
   * under `channelsContent.discord` (PUT /campaigns/{id}/channels/discord/content);
   * consumed by sendDiscord.
   */
  setDiscordContent(
    id: string,
    content: { text: string; channelId: string } & Record<string, unknown>,
    orgId?: string
  ) {
    return request<unknown>(
      {
        method: "PUT",
        url: `/campaigns/${id}/channels/discord/content`,
        data: content,
      },
      orgId
    );
  },

  // One channel post through the org's bot; see discord/discord-send.
  sendDiscord(id: string, orgId?: string) {
    return request<DiscordSendResult>(
      { method: "POST", url: `/campaigns/${id}/send-discord`, data: {} },
      orgId
    );
  },

  // WhatsApp: a pre-approved template (+ language), persisted via the generic
  // per-channel content route; sent per-contact to wallets with a bound number.
  setWhatsappContent(id: string, content: WhatsappContent, orgId?: string) {
    return request<unknown>(
      {
        method: "PUT",
        url: `/campaigns/${id}/channels/whatsapp/content`,
        data: content,
      },
      orgId
    );
  },
  sendWhatsApp(id: string, orgId?: string) {
    return request<CampaignChannelSendResult>(
      { method: "POST", url: `/campaigns/${id}/send-whatsapp`, data: {} },
      orgId
    );
  },

  // SMS: a single free-text body, persisted via the generic per-channel content
  // route; sent per-contact to wallets with an opted-in number.
  setSmsContent(id: string, content: SmsContentResult, orgId?: string) {
    return request<unknown>(
      {
        method: "PUT",
        url: `/campaigns/${id}/channels/sms/content`,
        data: content,
      },
      orgId
    );
  },
  sendSms(id: string, orgId?: string) {
    return request<CampaignChannelSendResult>(
      { method: "POST", url: `/campaigns/${id}/send-sms`, data: {} },
      orgId
    );
  },

  // X: a tweet (`text`) or, through the consent dialog, DMs (`dmText`).
  setXContent(
    id: string,
    data: { text: string } & Record<string, unknown>,
    orgId?: string
  ) {
    return request<unknown>(
      { method: "PUT", url: `/campaigns/${id}/channels/x/content`, data },
      orgId
    );
  },
  sendX(id: string, orgId?: string) {
    return request<CampaignChannelSendResult>(
      { method: "POST", url: `/campaigns/${id}/send-x`, data: {} },
      orgId
    );
  },

  // Farcaster: a public cast or a Mini App notification (farcaster/farcaster-send).
  setFarcasterContent(id: string, data: object, orgId?: string) {
    return request<unknown>(
      {
        method: "PUT",
        url: `/campaigns/${id}/channels/farcaster/content`,
        data,
      },
      orgId
    );
  },
  sendFarcaster(id: string, orgId?: string) {
    return request<CampaignChannelSendResult>(
      { method: "POST", url: `/campaigns/${id}/send-farcaster`, data: {} },
      orgId
    );
  },

  /**
   * The org's connected channels/sources (GET /organization/connections), used
   * to gate which channels the wizard offers. 404 -> none connected yet.
   */
  getChannelConnections(orgId?: string) {
    return request<ConnectionSummary[]>(
      {
        method: "GET",
        url: `/organization/connections`,
        params: { kind: "channel" },
      },
      orgId
    )
      .then((rows) => (Array.isArray(rows) ? rows : []))
      .catch((e) => {
        if (isNoDataError(e)) return [] as ConnectionSummary[];
        throw e;
      });
  },

  /** Per-campaign engagement funnel (GET /campaigns/{id}/analytics). */
  getAnalytics(id: string, orgId?: string) {
    return request<CampaignAnalytics>(
      { method: "GET", url: `/campaigns/${id}/analytics` },
      orgId
    );
  },

  /**
   * Org-wide per-channel funnels + monthly message allowance
   * (GET /campaigns/analytics/overview?days=, 1–90, default 30).
   */
  getAnalyticsOverview(days = 30, orgId?: string) {
    return request<CampaignAnalyticsOverview>(
      {
        method: "GET",
        url: "/campaigns/analytics/overview",
        params: { days },
      },
      orgId
    );
  },

  /**
   * Org-wide campaign recipients + email engagement per day
   * (GET /campaigns/analytics/time-series?period=7days|30days|90days).
   */
  getAnalyticsTimeSeries(
    period: CampaignAnalyticsPeriod = "30days",
    orgId?: string,
    opts?: { signal?: AbortSignal }
  ) {
    return request<CampaignTimeSeriesResponse>(
      {
        method: "GET",
        url: "/campaigns/analytics/time-series",
        params: { period },
        signal: opts?.signal,
      },
      orgId
    );
  },

  /**
   * Per-campaign recipients + engagement, org totals, and the completion vs
   * still-running split (GET /campaigns/analytics/summary).
   */
  getAnalyticsSummary(orgId?: string, opts?: { signal?: AbortSignal }) {
    return request<CampaignAnalyticsSummary>(
      {
        method: "GET",
        url: "/campaigns/analytics/summary",
        signal: opts?.signal,
      },
      orgId
    );
  },

  getCalendar(orgId?: string) {
    return request<unknown>(
      { method: "GET", url: "/campaigns/calendar" },
      orgId
    ).then((d) =>
      extractList(d).map((item) => {
        const obj = isJsonObject(item) ? item : {};
        return {
          id: String(obj.id ?? ""),
          name: String(obj.name ?? ""),
          status: typeof obj.status === "string" ? obj.status : undefined,
          scheduledFor:
            typeof obj.scheduledFor === "string" ? obj.scheduledFor : undefined,
          sentAt: typeof obj.sentAt === "string" ? obj.sentAt : undefined,
          ...obj,
        } as CampaignCalendarItem;
      })
    );
  },

  listCampaignTypes(orgId?: string) {
    return request<unknown>(
      { method: "GET", url: "/campaign-types" },
      orgId
    ).then((d) =>
      extractList(d).map((t) => {
        const obj = isJsonObject(t) ? t : {};
        const rawId = String(obj.id ?? obj.value ?? "");
        const normalizedId = toUiCampaignType(rawId) ?? rawId;
        const rest: Record<string, unknown> = { ...obj };
        delete rest.id;
        delete rest.value;
        delete rest.label;
        return {
          ...rest,
          id: normalizedId,
          label: obj.label ? String(obj.label) : undefined,
        } as CampaignTypeItem;
      })
    );
  },
};

/** The list row's send progress, or undefined when absent or malformed. */
export function toSendProgress(
  value: unknown
): CampaignSendProgress | undefined {
  if (!value || typeof value !== "object") return undefined;
  const v = value as Record<string, unknown>;
  const sent = Number(v.sent);
  const total = Number(v.total);
  const { state } = v;
  if (!Number.isFinite(sent) || !Number.isFinite(total) || total <= 0)
    return undefined;
  if (state !== "sending" && state !== "sent" && state !== "partly_sent")
    return undefined;
  return { sent: Math.min(Math.max(0, sent), total), total, state };
}
