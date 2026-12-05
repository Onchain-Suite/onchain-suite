import { queryOptions } from "@tanstack/react-query";
import type { AxiosError, AxiosRequestConfig } from "axios";

import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId, isJsonObject } from "@/lib/utils";

import { contactFieldsService } from "./contact-fields.service";
import type {
  AudienceImportEstimate,
  AudienceImportExportFormat,
  AudienceImportPlatform,
  AudiencePageParams,
  AudienceSearchParams,
  AudienceSuppressionsParams,
  CreateExportJobBody,
  CreateImportJobInput,
  CreateSegmentBody,
  DeleteSegmentOptions,
  EnrichProfileBody,
  EstimateImportInput,
  ImportUpgradeCheckout,
  ImportUpgradeCheckoutInput,
  ProfileActivityParams,
  ProfileContractActivityParams,
  ProfileEmailParams,
  ProfileTransactionParams,
  SegmentMemberRemoveResult,
  SegmentMembersAddResult,
} from "./contracts";

export type {
  AudienceImportEstimate,
  AudienceImportExportFormat,
  AudienceImportPlatform,
  ImportUpgradeCheckout,
} from "./contracts/imports";

/**
 * Company-vs-consumer email domain counts for the org
 * (GET /audience/email-domains/summary), classified server-side.
 * `withEmail = company + personal + disposable`;
 * `consumerDomain = personal + disposable`.
 */
export interface EmailDomainSummary {
  totalContacts: number;
  withEmail: number;
  companyDomain: number;
  consumerDomain: number;
  /** Every contact by kind; sums to `totalContacts`. Absent on an older backend. */
  byKind?: {
    company: number;
    personal: number;
    disposable: number;
    wallet_placeholder: number;
    invalid: number;
    unknown: number;
  };
  /** Contacts not yet stamped, classified for this answer. Diagnostic only. */
  classifiedOnTheFly?: number;
}

export interface AudienceOverview {
  total?: number;
  withWallet?: number;
  /** Contacts with a present, non-suppressed, non-risky email channel. */
  emailReachable?: number;
  /** Contacts reachable on in-app/wallet push (have a wallet). */
  pushReachable?: number;
  /** Contacts flagged `metadata.suppressed=true`. */
  suppressed?: number;
  /** Email-reachable contacts that have no wallet. */
  emailOnly?: number;
  avgHealth?: number;
  activeCount?: number;
  coolingCount?: number;
  coldCount?: number;
  updatedAt?: string;
  [key: string]: unknown;
}

/**
 * Per-channel reachability flags on a profile row (docs/backend.md 2026-08-12).
 * Booleans set only from real signals (email/wallet presence, verified ZK
 * social bindings) - never a heuristic.
 */
export interface AudienceChannels {
  email?: boolean;
  inapp?: boolean;
  farcaster?: boolean;
  x?: boolean;
  telegram?: boolean;
  discord?: boolean;
}

/**
 * On-chain summary on a profile row. `portfolioValueUsd` is a cached USD value
 * (no live fetch); `lifetimeEth` is always null server-side today (no native
 * ETH balance is persisted). `lifetimeValueUsd` is accepted as an alias some
 * responses use for the USD lifetime figure.
 */
export interface AudienceOnchain {
  lifetimeEth?: number | null;
  portfolioValueUsd?: number | null;
  lifetimeValueUsd?: number | null;
}

/** One token a wallet holds, for the Tokens column's icon chip. */
export interface WalletTokenChip {
  symbol: string | null;
  name: string | null;
  logoUrl: string | null;
  /** Chain slug the holding is on; lets a logo-less token (WETH, a synthetic)
   *  fall back to its chain icon. Absent until the backend field ships. */
  chain?: string | null;
}

/** A DeFi protocol resolved against the DefiLlama catalogue (Apps column):
 *  the wallet's slug, its brand name, and ordered logo sources. */
export interface WalletProtocolChip {
  slug: string;
  name: string | null;
  logoUrls: string[];
}

/** One wallet's on-chain summary from POST /audience/wallets/onchain-summary:
 *  the chains it's active on, the DeFi protocols it uses, and its top tokens. */
export interface WalletOnchainSummaryEntry {
  chains: string[];
  /** Raw protocol slugs (back-compat); prefer `protocolChips` for display. */
  protocols: string[];
  /** Protocols resolved to name + logo from the catalogue. Absent on older
   *  backends, so the client falls back to `protocols`. */
  protocolChips?: WalletProtocolChip[];
  tokens: WalletTokenChip[];
}

/** Keyed by lowercased wallet address; wallets with no activity are absent. */
export type WalletOnchainSummaryMap = Record<string, WalletOnchainSummaryEntry>;

export interface AudienceProfileWallet {
  address: string;
  chain?: string;
  isPrimary?: boolean;
}

export interface AudienceProfile {
  id: string;
  name?: string;
  email?: string;
  wallet?: string;
  walletAddress?: string;
  wallets?: AudienceProfileWallet[];
  status?: string;
  healthScore?: number;
  engagement?: string;
  tags?: string[] | Array<Record<string, unknown>>;
  attributes?: Record<string, unknown>;
  lastAction?: Record<string, unknown>;
  channels?: AudienceChannels;
  zkProtected?: boolean;
  onchain?: AudienceOnchain;
  [key: string]: unknown;
}

export interface AudienceTag {
  /** Stable tag id - renames/deletes target this, never the name. */
  id?: string;
  name: string;
  [key: string]: unknown;
}

/** `{ id, name }` for a list a tag backs (carried on `TAG_BACKS_LISTS`). */
export interface TagBackedList {
  id: string;
  name: string;
}

/** Success shape of `DELETE /audience/tags/{tagId}`. */
export interface DeleteTagResult {
  deleted?: boolean | number;
  detachedFrom?: number;
  listsAffected?: number;
}

/** Success shape of `DELETE /audience/segments/{id}` (a list is a saved view;
 *  the backing tag and every contact are kept). */
export interface DeleteSegmentResult {
  deleted?: boolean | number;
  contactsKept?: number;
  contactsDeleted?: number;
}

/**
 * Thrown by {@link audienceService.deleteTag} when the tag defines one or more
 * lists (backend 400 `TAG_BACKS_LISTS`). Carries the affected `lists` so the UI
 * can name them before offering a forced delete. `instanceof` this, or check
 * `.code === "TAG_BACKS_LISTS"`.
 */
export class TagBacksListsError extends Error {
  readonly code = "TAG_BACKS_LISTS" as const;
  readonly lists: TagBackedList[];
  constructor(lists: TagBackedList[], message?: string) {
    super(message ?? "This tag defines one or more lists.");
    this.name = "TagBacksListsError";
    this.lists = lists;
  }
}

/** Narrow an unknown payload into `{ id, name }[]` list rows. */
const toTagBackedLists = (value: unknown): TagBackedList[] => {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry): TagBackedList | null => {
      if (!isJsonObject(entry)) return null;
      const id =
        typeof entry.id === "string"
          ? entry.id
          : typeof entry.id === "number"
            ? String(entry.id)
            : "";
      const name = typeof entry.name === "string" ? entry.name : "";
      if (!id && !name) return null;
      return { id, name };
    })
    .filter((row): row is TagBackedList => row !== null);
};

export interface ListProfilesParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: "verified" | "pending" | "unverified" | string;
  tag?: string;
  engagement?: "active" | "cooling" | "cold" | string;
  hasWallet?: boolean;
  sort?: "name" | "healthScore" | "lastActionAt" | string;
  direction?: "asc" | "desc" | string;
  include?: string;
}

/** One platform preset from `GET /audience/imports/presets`. */
export interface AudienceImportPreset {
  platform: AudienceImportPlatform | string;
  label: string;
  /** CSV header → audience field map, when the backend exposes it. */
  mapping?: Record<string, string>;
}

export type AudienceJobState =
  "queued" | "processing" | "completed" | "failed" | "cancelled";

/** One labelled outcome in the per-import report (see GET .../imports/:id/report). */
export interface AudienceImportReportBucket {
  key: string;
  label: string;
  count: number;
  description: string;
  tone: "positive" | "neutral" | "warning" | "negative";
  /** A CSV of the affected rows, when one was produced. */
  fileUrl?: string | null;
  /** True when the count is a derived floor, not an exact persisted counter. */
  approximate?: boolean;
}

export interface AudienceImportReport {
  jobId: string;
  status: string;
  dryRun: boolean;
  format: string;
  createdAt: string | null;
  finishedAt: string | null;
  totalRows: number | null;
  imported: number;
  buckets: AudienceImportReportBucket[];
  summary: string;
}

export interface AudienceImportJobStatus {
  jobId: string;
  state: AudienceJobState | string;
  format?: AudienceImportExportFormat | string;
  createdAt?: string;
  startedAt?: string;
  finishedAt?: string;
  progress?: number;
  totalRows?: number;
  processedRows?: number;
  createdCount?: number;
  updatedCount?: number;
  skippedCount?: number;
  errorCount?: number;
  // Rows stored but held UNMAILABLE because they crossed the plan contact cap.
  // Not errors, not lost - released when capacity frees up. `undefined` means
  // the job predates quarantine; `0` means nothing was held (render these two
  // differently).
  quarantinedCount?: number;
  errorSample?: AudienceImportIssue[];
  // Rows that imported but with something missing (e.g. no resolvable wallet).
  // Same shape as `errorSample`, but a different statement: the row LANDED.
  // Codes include WALLET_UNRECOGNISED / WALLET_NAME_NOT_RESOLVED; `message` is
  // written for the customer - render it verbatim.
  warnings?: AudienceImportIssue[];
  // Present once the import verifier pass ran (absent on dry-run / pre-feature
  // jobs). `good` = imported + mailable, `bad` = newly suppressed this import
  // (undeliverable), `suppressed` = already suppressed before this import.
  verification?: {
    good?: number;
    bad?: number;
    suppressed?: number;
    deepVerified?: number;
    capReached?: boolean;
    rejectedListAvailable?: boolean;
    suppressedListAvailable?: boolean;
  };
  // Opaque backend summary blob; some deployments nest warnings/counts here.
  result?: Record<string, unknown>;
}

/** One per-row import issue - an error (row dropped) or a warning (row kept). */
export interface AudienceImportIssue {
  rowNumber?: number;
  key?: string;
  message?: string;
  code?: string;
  severity?: string;
}

export interface AudienceExportJobStatus {
  jobId: string;
  state: AudienceJobState | string;
  format?: AudienceImportExportFormat | string;
  createdAt?: string;
  startedAt?: string;
  finishedAt?: string;
  progress?: number;
  totalRows?: number;
  processedRows?: number;
  downloadUrl?: string;
  expiresAt?: string;
  fileSizeBytes?: number;
}

export interface AudienceAttributeKey {
  key: string;
  type: "string" | "number" | "boolean" | "date" | string;
  label?: string;
  exampleValues?: string[];
  countProfiles?: number;
}

export interface AudienceAttributeValue {
  value: string;
  count: number;
}

export interface AudienceAttributeValuesResponse {
  key: string;
  values: AudienceAttributeValue[];
}

export interface AudienceProfileHealth {
  score: number;
  trend: "up" | "down" | "stable" | string;
  updatedAt: string;
  factors?: AudienceHealthFactor[];
}

/**
 * One signal behind the health score. The backend sends
 * `{ key, label, points, max, detail }` (audience.service computeHealth);
 * `value` / `weight` are the older shape this type used to assume, kept
 * optional so an older payload still renders. Every field may be missing on a
 * contact with no data, so nothing here is safe to print raw.
 */
export interface AudienceHealthFactor {
  key: string;
  label?: string;
  points?: number;
  max?: number;
  detail?: string;
  value?: number | string | null;
  weight?: number;
}

export interface AudienceProfileChurn {
  risk: "low" | "medium" | "high" | string;
  score: number;
  predictedLtvUsd?: number;
  updatedAt: string;
  explanation?: string[];
}

export interface AudienceProfileActivityEvent {
  id: string;
  type: string;
  title: string;
  description?: string;
  at: string;
  metadata?: Record<string, unknown>;
}

export interface AudienceProfileEmailEvent {
  id: string;
  campaignId: string;
  subject: string;
  status: "sent" | "opened" | "clicked" | "bounced" | string;
  sentAt: string;
  openedAt?: string | null;
  clickedAt?: string | null;
}

export interface AudienceProfileActivityPage {
  items: AudienceProfileActivityEvent[];
  nextCursor?: string;
}

export interface AudienceProfileEmailPage {
  items: AudienceProfileEmailEvent[];
  nextCursor?: string;
}

export interface AudienceProfileTransaction {
  hash: string;
  from: string;
  to: string;
  value: string;
  valueUsd?: number;
  asset?: string;
  blockNumber: number;
  blockTimestamp: string;
  status?: string;
  method?: string;
  contractAddress?: string;
  /** Chain identifier (e.g. `eth-mainnet`) when the backend includes it. */
  chain?: string;
}

export interface AudienceProfileContractActivityResponse {
  items: AudienceProfileContractActivity[];
  refreshedAt?: string;
}

export interface AudienceProfileContractActivity {
  contractAddress: string;
  contractName?: string;
  label?: string;
  volumeUsd?: number;
  txCount: number;
  /** Chain identifier (e.g. `eth-mainnet`) when the backend includes it. */
  chain?: string;
  /** ISO timestamp of the most recent interaction, when provided. */
  lastInteractionAt?: string;
}

export interface AudienceProfileDappStats {
  total_volume_usd: number;
  transactions_count: number;
  active_days: number;
}

export interface AudienceSegment {
  id: string;
  name: string;
  count?: number;
  starred?: boolean;
  criteria?: unknown;
  updatedAt?: string;
  /**
   * Channels the list can actually deliver on, computed live from members
   * (email = deliverable + non-suppressed; push = connected wallet). From
   * `GET /audience/segments` (docs/backend.md 2026-08-13). Undefined on older
   * responses that predate the field.
   */
  reachableVia?: ("email" | "push")[];
  [key: string]: unknown;
}

/** A member row from `GET /audience/segments/{id}` (list/tag detail). */
export interface AudienceSegmentMember {
  id: string;
  name?: string;
  email?: string;
  walletAddress?: string;
  emailReachable?: boolean;
  pushReachable?: boolean;
  tags?: string[];
  addedAt?: string;
  [key: string]: unknown;
}

/** `GET /audience/segments/{id}` - the list plus a paginated member page. */
export interface AudienceSegmentDetail extends AudienceSegment {
  members?: {
    data?: AudienceSegmentMember[];
    items?: AudienceSegmentMember[];
    meta?: {
      page?: number;
      limit?: number;
      totalItems?: number;
      totalPages?: number;
    };
  };
}

/** Normalized suppression reason enum (docs/backend.md 2026-08-19). */
export type SuppressionReason =
  | "hard_bounce"
  | "soft_bounce"
  | "complaint"
  | "unsubscribe"
  | "manual"
  | string;

/** One row from `GET /audience/suppressions`. */
export interface AudienceSuppression {
  contactId: string;
  email?: string;
  reason?: SuppressionReason;
  source?: string;
  suppressedAt?: string;
  detail?: string;
  [key: string]: unknown;
}

export interface AudienceSuppressionsResponse {
  items: AudienceSuppression[];
  total?: number;
  page?: number;
  limit?: number;
}

/** `GET /audience/sync` - wallet-sync job status (two phases). */
export interface AudienceSyncStatus {
  jobId?: string;
  state?: AudienceJobState | string;
  progress?: number;
  totalWallets?: number;
  dispatch?: Record<string, unknown>;
  enrichment?: Record<string, unknown>;
  outcome?: string;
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
    const data = err.response?.data;
    const nestedError =
      isJsonObject(data) && isJsonObject(data.error) ? data.error : undefined;
    const message = isJsonObject(nestedError)
      ? nestedError.message
      : isJsonObject(data)
        ? data.message
        : typeof data === "string"
          ? data
          : (err.message ?? "Audience request failed");
    // Keep the HTTP status and the backend domain `code` on the Error. Flattening
    // to the message string alone threw both away, so the import UI could not
    // tell a 402 (payment), 409 (contact limit), 400 (bad list) or 5xx apart and
    // collapsed every failure to one generic toast. Callers branch on these.
    const code =
      isJsonObject(nestedError) && typeof nestedError.code === "string"
        ? nestedError.code
        : isJsonObject(data) && typeof data.code === "string"
          ? data.code
          : undefined;
    const error = new Error(String(message), { cause: e }) as Error & {
      status?: number;
      code?: string;
    };
    error.status = err.response?.status;
    error.code = code;
    throw error;
  }
};

/**
 * A GET on a collection that 404s means the resource doesn't exist yet for this
 * org (a brand-new / empty workspace), not that the request failed. The list
 * callers treat that as "no data" (empty result) so the UI shows the empty
 * state - "No contacts yet" - rather than an error banner. Real failures (5xx,
 * network, auth) keep their thrown error so the error state still surfaces them;
 * we never mask a genuine backend outage as "nothing here".
 */
const isNoDataError = (error: unknown): boolean => {
  const cause = (error as { cause?: unknown } | null)?.cause;
  return (cause as AxiosError | undefined)?.response?.status === 404;
};

const extractItems = <T>(payload: unknown): T[] => {
  const root = extractData<unknown>(payload);
  if (Array.isArray(root)) return root as T[];
  if (isJsonObject(root) && Array.isArray(root.items)) return root.items as T[];
  if (isJsonObject(root) && Array.isArray(root.data)) return root.data as T[];
  return [];
};

/** "constant_contact" → "Constant Contact". */
const prettifyPlatformId = (platform: string) =>
  platform
    .split(/[_-]+/)
    .filter((part) => part.length > 0)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");

const toStringMap = (value: unknown): Record<string, string> | undefined => {
  if (!isJsonObject(value)) return undefined;
  const entries = Object.entries(value).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string"
  );
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
};

/**
 * Normalize `GET /audience/imports/presets` into {@link AudienceImportPreset}
 * rows. Accepts an array of preset objects, an array of platform ids, a
 * `{ presets | platforms: [...] }` wrapper, or a platform-keyed object.
 */
export const normalizeImportPresets = (
  payload: unknown
): AudienceImportPreset[] => {
  const root = extractData<unknown>(payload);
  const rootObj = isJsonObject(root) ? root : undefined;
  const list = Array.isArray(root)
    ? root
    : Array.isArray(rootObj?.presets)
      ? rootObj.presets
      : Array.isArray(rootObj?.platforms)
        ? rootObj.platforms
        : rootObj
          ? Object.entries(rootObj).map(([platform, value]) => ({
              platform,
              ...(isJsonObject(value) ? value : {}),
            }))
          : [];

  return list
    .map((entry): AudienceImportPreset | null => {
      if (typeof entry === "string" && entry.trim().length > 0) {
        const platform = entry.trim();
        return { platform, label: prettifyPlatformId(platform) };
      }
      if (!isJsonObject(entry)) return null;
      const platform =
        typeof entry.platform === "string" && entry.platform.trim().length > 0
          ? entry.platform.trim()
          : typeof entry.id === "string" && entry.id.trim().length > 0
            ? entry.id.trim()
            : null;
      if (!platform) return null;
      return {
        platform,
        label:
          typeof entry.label === "string" && entry.label.trim().length > 0
            ? entry.label.trim()
            : typeof entry.name === "string" && entry.name.trim().length > 0
              ? entry.name.trim()
              : prettifyPlatformId(platform),
        mapping: toStringMap(entry.mapping ?? entry.headers),
      };
    })
    .filter((row): row is AudienceImportPreset => row !== null);
};

export const audienceService = {
  getOverview(orgId?: string) {
    return request<AudienceOverview>(
      { method: "GET", url: "/audience/overview" },
      orgId
    );
  },

  /** Company-vs-consumer email domain counts, computed server-side. */
  getEmailDomainSummary(options?: { signal?: AbortSignal }, orgId?: string) {
    return request<EmailDomainSummary>(
      {
        method: "GET",
        url: "/audience/email-domains/summary",
        signal: options?.signal,
      },
      orgId
    );
  },

  listProfiles(
    params?: ListProfilesParams,
    orgId?: string,
    options?: { signal?: AbortSignal }
  ) {
    const normalizedParams: ListProfilesParams = {
      page: params?.page,
      ...params,
      limit:
        typeof params?.limit === "number" && params.limit > 0
          ? Math.min(params.limit, 200)
          : 200,
    };
    return request<
      | { items?: AudienceProfile[]; data?: AudienceProfile[]; meta?: unknown }
      | { data?: AudienceProfile[]; meta?: unknown }
      | AudienceProfile[]
    >(
      {
        method: "GET",
        url: "/audience/profiles",
        params: normalizedParams,
        signal: options?.signal,
      },
      orgId
    ).catch((e) => {
      if (isNoDataError(e)) return { items: [] as AudienceProfile[] };
      throw e;
    });
  },

  /**
   * What each wallet interacts with on-chain, for one audience page - the chains
   * it has activity on (Chains column) and the DeFi protocols it holds positions
   * in (Apps column). Backs both columns from one request. POST (not GET)
   * because a page of wallet addresses overflows a query string; the backend
   * caps the batch at 200. Keyed by lowercased wallet address; wallets with no
   * activity are absent. A 404 (endpoint not deployed yet) resolves to `{}` so
   * the columns degrade to empty rather than erroring the whole table.
   */
  getWalletOnchainSummary(wallets: string[], orgId?: string) {
    const clean = Array.from(
      new Set(
        wallets
          .filter(
            (w): w is string => typeof w === "string" && w.trim().length > 0
          )
          .map((w) => w.trim())
      )
    );
    const empty: WalletOnchainSummaryMap = {};
    if (clean.length === 0) return Promise.resolve(empty);
    return request<WalletOnchainSummaryMap>(
      {
        method: "POST",
        url: "/audience/wallets/onchain-summary",
        data: { wallets: clean },
      },
      orgId
    ).catch((e) => {
      if (isNoDataError(e)) return empty;
      throw e;
    });
  },

  listSegments(params?: AudienceSearchParams, orgId?: string) {
    return request<
      | { items?: AudienceSegment[]; data?: AudienceSegment[] }
      | AudienceSegment[]
    >({ method: "GET", url: "/audience/segments", params }, orgId).then((res) =>
      extractItems<AudienceSegment>(res)
    );
  },

  createSegment(body: CreateSegmentBody, orgId?: string) {
    return request<AudienceSegment>(
      { method: "POST", url: "/audience/segments", data: body },
      orgId
    );
  },

  /** `PATCH /audience/segments/{id}` `{ name }` - rename a list. */
  renameSegment(id: string, name: string, orgId?: string) {
    return request<AudienceSegment>(
      {
        method: "PATCH",
        url: `/audience/segments/${encodeURIComponent(id)}`,
        data: { name },
      },
      orgId
    );
  },

  /**
   * `DELETE /audience/segments/{id}` - remove the saved view only. The backing
   * tag and every contact are left alone; the response reports `contactsKept`.
   */
  deleteSegment(id: string, opts?: DeleteSegmentOptions, orgId?: string) {
    return request<DeleteSegmentResult>(
      {
        method: "DELETE",
        url: `/audience/segments/${encodeURIComponent(id)}`,
        // Only send a body for the destructive variant; the plain delete stays
        // bodyless. confirmCount must match the live member count server-side.
        data: opts?.deleteContacts
          ? { deleteContacts: true, confirmCount: opts.confirmCount }
          : undefined,
      },
      orgId
    );
  },

  /**
   * `DELETE /audience/segments/{id}/members/{profileId}` - remove one contact
   * from a list (detaches the backing tag). The contact itself is kept.
   */
  removeSegmentMember(id: string, profileId: string, orgId?: string) {
    return request<SegmentMemberRemoveResult>(
      {
        method: "DELETE",
        url: `/audience/segments/${encodeURIComponent(
          id
        )}/members/${encodeURIComponent(profileId)}`,
      },
      orgId
    );
  },

  createProfile(body: Record<string, unknown>, orgId?: string) {
    return request<AudienceProfile>(
      { method: "POST", url: "/audience/profiles", data: body },
      orgId
    );
  },

  getProfile(id: string, params?: { include?: string }, orgId?: string) {
    return request<AudienceProfile>(
      { method: "GET", url: `/audience/profiles/${id}`, params },
      orgId
    );
  },

  updateProfile(id: string, body: Record<string, unknown>, orgId?: string) {
    return request<AudienceProfile>(
      { method: "PUT", url: `/audience/profiles/${id}`, data: body },
      orgId
    );
  },

  deleteProfile(id: string, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "DELETE", url: `/audience/profiles/${id}` },
      orgId
    );
  },

  /**
   * Delete EVERY contact in the org (`DELETE /audience/profiles`, OWNER/ADMIN).
   * `confirmCount` must equal the current contact count or the backend returns
   * 400 `CONTACT_COUNT_MISMATCH { expected, received }` so the UI can re-prompt
   * with the real number - there is no undo.
   */
  deleteAllProfiles(confirmCount: number, orgId?: string) {
    return request<{ deleted?: number }>(
      {
        method: "DELETE",
        url: "/audience/profiles",
        data: { confirmCount },
      },
      orgId
    );
  },

  listTags(orgId?: string) {
    return request<
      { items?: AudienceTag[]; data?: AudienceTag[] } | AudienceTag[]
    >({ method: "GET", url: "/audience/tags" }, orgId);
  },

  createTag(body: { name: string }, orgId?: string) {
    return request<AudienceTag>(
      { method: "POST", url: "/audience/tags", data: body },
      orgId
    );
  },

  /**
   * `PATCH /audience/tags/{tagId}` `{ name }` - renames the tag IN PLACE (the
   * id is stable, so a list's `criteria.tagIds` keeps pointing at it). Rejects
   * with the friendly message on 400 `TAG_NAME_TAKEN`; callers key off it.
   */
  renameTag(tagId: string, name: string, orgId?: string) {
    return request<AudienceTag>(
      {
        method: "PATCH",
        url: `/audience/tags/${encodeURIComponent(tagId)}`,
        data: { name },
      },
      orgId
    );
  },

  /**
   * `DELETE /audience/tags/{tagId}` (query `?force=true` only when forced).
   * When the tag backs a list the backend refuses with 400 `TAG_BACKS_LISTS`
   * and lists the affected lists in the body; the shared `request` helper would
   * flatten that to a message, so this call talks to axios directly and rejects
   * with a {@link TagBacksListsError} exposing `{ code, lists }`. Never pass
   * `force` on the first try - surface the lists, confirm, then retry forced.
   */
  deleteTag(
    tagId: string,
    opts?: { force?: boolean },
    orgId?: string
  ): Promise<DeleteTagResult> {
    const resolvedOrgId = pickOrgId(orgId);
    const headers = {
      ...(resolvedOrgId ? { "x-org-id": resolvedOrgId } : {}),
      "x-onchain-silent-error": "1",
    };
    return apiClient
      .request<unknown>({
        method: "DELETE",
        url: `/audience/tags/${encodeURIComponent(tagId)}`,
        params: opts?.force ? { force: true } : undefined,
        headers,
      })
      .then((res) => extractData<DeleteTagResult>(res.data))
      .catch((e) => {
        const err = e as AxiosError<unknown>;
        const data = err.response?.data;
        // The refusal body nests under `.error` (message/code/lists); some
        // shapes put fields at the top level - read both.
        const nested =
          isJsonObject(data) && isJsonObject(data.error) ? data.error : null;
        const codeSource = nested ?? (isJsonObject(data) ? data : null);
        const code =
          codeSource && typeof codeSource.code === "string"
            ? codeSource.code
            : undefined;
        if (code === "TAG_BACKS_LISTS") {
          const lists = toTagBackedLists(
            nested?.lists ?? (isJsonObject(data) ? data.lists : undefined)
          );
          const message =
            codeSource && typeof codeSource.message === "string"
              ? codeSource.message
              : undefined;
          throw new TagBacksListsError(lists, message);
        }
        const message =
          codeSource && typeof codeSource.message === "string"
            ? codeSource.message
            : (err.message ?? "Couldn't delete tag");
        throw new Error(String(message), { cause: e });
      });
  },

  addTagsToProfile(id: string, body: { tags: string[] }, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "PUT", url: `/audience/profiles/${id}/tags`, data: body },
      orgId
    );
  },

  removeTagFromProfile(id: string, tagName: string, orgId?: string) {
    return request<{ success?: boolean }>(
      {
        method: "DELETE",
        url: `/audience/profiles/${id}/tags/${encodeURIComponent(tagName)}`,
      },
      orgId
    );
  },

  listAttributes(params?: AudienceSearchParams, orgId?: string) {
    return request<{ keys: AudienceAttributeKey[] }>(
      { method: "GET", url: "/audience/attributes", params },
      orgId
    );
  },

  listAttributeKeys(params?: AudienceSearchParams, orgId?: string) {
    return request<{ keys: AudienceAttributeKey[] }>(
      { method: "GET", url: "/audience/attributes/keys", params },
      orgId
    );
  },

  listAttributeValues(
    key: string,
    params?: AudienceSearchParams,
    orgId?: string
  ) {
    return request<AudienceAttributeValuesResponse>(
      {
        method: "GET",
        url: `/audience/attributes/${encodeURIComponent(key)}/values`,
        params,
      },
      orgId
    );
  },

  getProfileActivity(
    id: string,
    params?: ProfileActivityParams,
    orgId?: string
  ) {
    return request<AudienceProfileActivityPage>(
      { method: "GET", url: `/audience/profiles/${id}/activity`, params },
      orgId
    );
  },

  getProfileEmails(id: string, params?: ProfileEmailParams, orgId?: string) {
    return request<AudienceProfileEmailPage>(
      { method: "GET", url: `/audience/profiles/${id}/emails`, params },
      orgId
    );
  },

  getProfileTransactions(
    id: string,
    params?: ProfileTransactionParams,
    orgId?: string
  ) {
    return request<
      {
        items: AudienceProfileTransaction[];
        nextCursor?: string;
      } & { meta?: Record<string, unknown> }
    >(
      { method: "GET", url: `/audience/profiles/${id}/transactions`, params },
      orgId
    );
  },

  getProfileContractActivity(
    id: string,
    params?: ProfileContractActivityParams,
    orgId?: string
  ) {
    return request<AudienceProfileContractActivityResponse>(
      {
        method: "GET",
        url: `/audience/profiles/${id}/contract-activity`,
        params,
      },
      orgId
    );
  },

  getProfileDappStats(id: string, params?: { chain?: string }, orgId?: string) {
    return request<AudienceProfileDappStats>(
      {
        method: "GET",
        url: `/audience/profiles/${encodeURIComponent(id)}/dapp-stats`,
        params,
      },
      orgId
    );
  },

  getProfileHealth(id: string, orgId?: string) {
    return request<AudienceProfileHealth>(
      { method: "GET", url: `/audience/profiles/${id}/health` },
      orgId
    );
  },

  getProfileChurn(id: string, orgId?: string) {
    return request<AudienceProfileChurn>(
      { method: "GET", url: `/audience/profiles/${id}/churn` },
      orgId
    );
  },

  enrichProfile(id: string, body?: EnrichProfileBody, orgId?: string) {
    return request<{ jobId: string }>(
      {
        method: "POST",
        url: `/audience/profiles/${id}/enrich`,
        data: body ?? {},
      },
      orgId
    );
  },

  /**
   * `GET /audience/imports/presets` - platform CSV-header presets for
   * `createImportJob`'s `platform` option. Callers cache this aggressively
   * (long `staleTime`) and degrade to the manual-only flow when it fails.
   */
  async listImportPresets(orgId?: string): Promise<AudienceImportPreset[]> {
    const payload = await request<unknown>(
      { method: "GET", url: "/audience/imports/presets" },
      orgId
    );
    return normalizeImportPresets(payload);
  },

  createImportJob(input: CreateImportJobInput, orgId?: string) {
    const fd = new FormData();
    fd.append("file", input.file);
    if (input.mapping && Object.keys(input.mapping).length > 0) {
      fd.append("mapping", JSON.stringify(input.mapping));
    }
    if (input.options && Object.keys(input.options).length > 0) {
      fd.append("options", JSON.stringify(input.options));
    }

    const params: Record<string, unknown> = { ...(input.query ?? {}) };
    if (input.format) params.format = input.format;
    if (input.platform && input.platform.trim().length > 0) {
      params.platform = input.platform.trim();
    }

    return request<{ jobId?: string; id?: string } & AudienceImportJobStatus>(
      {
        method: "POST",
        url: "/audience/imports",
        data: fd,
        params,
        headers: { "Content-Type": "multipart/form-data" },
      },
      orgId
    );
  },

  /**
   * `POST /audience/imports/estimate` - dry pre-check (no writes): parses the
   * file to count rows, prices the PAYG verification against the wallet, and
   * reports plan contact-cap headroom. The import UI calls this after column
   * mapping to block on a wallet shortfall and warn on a cap overflow before it
   * commits the real import.
   */
  estimateImport(input: EstimateImportInput, orgId?: string) {
    const fd = new FormData();
    fd.append("file", input.file);
    const params: Record<string, unknown> = {};
    if (input.format) params.format = input.format;
    if (input.dedupeKey) params.dedupeKey = input.dedupeKey;
    return request<AudienceImportEstimate>(
      {
        method: "POST",
        url: "/audience/imports/estimate",
        data: fd,
        params,
        headers: { "Content-Type": "multipart/form-data" },
      },
      orgId
    );
  },

  /**
   * `POST /billing/checkout/import-upgrade` - the "upgrade & import" flow for an
   * over-cap import: holds the import server-side, starts a plan-upgrade checkout
   * sized to cover the whole file, and resumes the import on payment. Returns the
   * held job id and the checkout to redirect to. OWNER-only on the backend.
   */
  startImportUpgradeCheckout(
    input: ImportUpgradeCheckoutInput,
    orgId?: string
  ) {
    const fd = new FormData();
    fd.append("file", input.file);
    if (input.mapping && Object.keys(input.mapping).length > 0) {
      fd.append("mapping", JSON.stringify(input.mapping));
    }

    const params: Record<string, unknown> = { ...(input.query ?? {}) };
    if (input.format) params.format = input.format;
    if (input.platform && input.platform.trim().length > 0) {
      params.platform = input.platform.trim();
    }
    if (input.billingCycle) params.billingCycle = input.billingCycle;
    if (input.paymentMethod) params.paymentMethod = input.paymentMethod;

    return request<ImportUpgradeCheckout>(
      {
        method: "POST",
        url: "/billing/checkout/import-upgrade",
        data: fd,
        params,
        headers: { "Content-Type": "multipart/form-data" },
      },
      orgId
    );
  },

  getImportJob(jobId: string, orgId?: string) {
    return request<AudienceImportJobStatus>(
      { method: "GET", url: `/audience/imports/${encodeURIComponent(jobId)}` },
      orgId
    );
  },

  cancelImportJob(jobId: string, orgId?: string) {
    return request<{ success?: boolean } & { jobId?: string; state?: string }>(
      {
        method: "POST",
        url: `/audience/imports/${encodeURIComponent(jobId)}/cancel`,
      },
      orgId
    );
  },

  async downloadImportErrors(jobId: string, orgId?: string) {
    const resolvedOrgId = pickOrgId(orgId);
    const headers = {
      ...(resolvedOrgId ? { "x-org-id": resolvedOrgId } : {}),
      "x-onchain-silent-error": "1",
    };
    const res = await apiClient.request<Blob>({
      method: "GET",
      url: `/audience/imports/${encodeURIComponent(jobId)}/errors`,
      responseType: "blob",
      headers,
    });
    return res.data;
  },

  /** `GET /audience/imports/:jobId/report` - the per-import outcome breakdown. */
  getImportReport(jobId: string, orgId?: string) {
    return request<AudienceImportReport>(
      {
        method: "GET",
        url: `/audience/imports/${encodeURIComponent(jobId)}/report`,
      },
      orgId
    );
  },

  /** `GET /audience/imports/:jobId/report.pdf` - the same report as a PDF blob. */
  async downloadImportReportPdf(jobId: string, orgId?: string) {
    const resolvedOrgId = pickOrgId(orgId);
    const headers = {
      ...(resolvedOrgId ? { "x-org-id": resolvedOrgId } : {}),
      "x-onchain-silent-error": "1",
    };
    const res = await apiClient.request<Blob>({
      method: "GET",
      url: `/audience/imports/${encodeURIComponent(jobId)}/report.pdf`,
      responseType: "blob",
      headers,
    });
    return res.data;
  },

  createExportJob(body: CreateExportJobBody, orgId?: string) {
    return request<{ jobId?: string; id?: string } & AudienceExportJobStatus>(
      { method: "POST", url: "/audience/exports", data: body },
      orgId
    );
  },

  getExportJob(jobId: string, orgId?: string) {
    return request<AudienceExportJobStatus>(
      { method: "GET", url: `/audience/exports/${encodeURIComponent(jobId)}` },
      orgId
    );
  },

  cancelExportJob(jobId: string, orgId?: string) {
    return request<{ success?: boolean } & { jobId?: string; state?: string }>(
      {
        method: "POST",
        url: `/audience/exports/${encodeURIComponent(jobId)}/cancel`,
      },
      orgId
    );
  },

  async downloadExport(jobId: string, orgId?: string) {
    const resolvedOrgId = pickOrgId(orgId);
    const headers = {
      ...(resolvedOrgId ? { "x-org-id": resolvedOrgId } : {}),
      "x-onchain-silent-error": "1",
    };
    const res = await apiClient.request<Blob>({
      method: "GET",
      url: `/audience/exports/${encodeURIComponent(jobId)}/download`,
      responseType: "blob",
      headers,
    });
    return res.data;
  },

  /** `GET /audience/segments/{id}` - list/tag detail + a paginated member page. */
  getSegment(id: string, params?: AudiencePageParams, orgId?: string) {
    return request<AudienceSegmentDetail>(
      {
        method: "GET",
        url: `/audience/segments/${encodeURIComponent(id)}`,
        params,
      },
      orgId
    );
  },

  /** `POST /audience/segments/{id}/members` - add contacts to a list. */
  addSegmentMembers(segmentId: string, profileIds: string[], orgId?: string) {
    return request<SegmentMembersAddResult>(
      {
        method: "POST",
        url: `/audience/segments/${encodeURIComponent(segmentId)}/members`,
        data: { profileIds },
      },
      orgId
    );
  },

  /** `GET /audience/suppressions` - the email suppression list. */
  listSuppressions(params?: AudienceSuppressionsParams, orgId?: string) {
    return request<AudienceSuppressionsResponse | AudienceSuppression[]>(
      { method: "GET", url: "/audience/suppressions", params },
      orgId
    ).then((res) =>
      Array.isArray(res)
        ? { items: res, total: res.length }
        : { items: res.items ?? [], total: res.total, page: res.page }
    );
  },

  /** `DELETE /audience/suppressions/{contactId}` - un-suppress (reinstate). */
  reinstateSuppression(contactId: string, orgId?: string) {
    return request<{ success?: boolean }>(
      {
        method: "DELETE",
        url: `/audience/suppressions/${encodeURIComponent(contactId)}`,
      },
      orgId
    );
  },

  /** `POST /audience/suppressions` - manually suppress an existing contact's email. */
  suppressEmail(email: string, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "POST", url: "/audience/suppressions", data: { email } },
      orgId
    );
  },

  /** `POST /audience/sync` (202) - enqueue a wallet sync for the org. */
  syncWallets(force?: boolean, orgId?: string) {
    return request<AudienceSyncStatus>(
      {
        method: "POST",
        url: "/audience/sync",
        data: force ? { force: true } : {},
      },
      orgId
    );
  },

  /**
   * `GET /audience/sync` with no jobId: the org's latest wallet sync, or `null`
   * when it has never synced. The backend answers that case with 404 today (200
   * with `data: null` once its change ships); both mean "never synced". Any
   * other failure is thrown, so an outage never reads as "not synced".
   */
  async getLatestSync(orgId?: string): Promise<AudienceSyncStatus | null> {
    try {
      const status = await request<AudienceSyncStatus | null>(
        { method: "GET", url: "/audience/sync" },
        orgId
      );
      return status ?? null;
    } catch (error) {
      if (isNoDataError(error)) return null;
      throw error;
    }
  },

  /** `GET /audience/sync[?jobId=]` - poll the most recent (or a specific) sync. */
  getSyncStatus(jobId?: string, orgId?: string) {
    return request<AudienceSyncStatus>(
      {
        method: "GET",
        url: "/audience/sync",
        params: jobId ? { jobId } : undefined,
      },
      orgId
    );
  },

  async downloadImportRejected(jobId: string, orgId?: string) {
    const resolvedOrgId = pickOrgId(orgId);
    const res = await apiClient.request<Blob>({
      method: "GET",
      url: `/audience/imports/${encodeURIComponent(jobId)}/rejected.csv`,
      responseType: "blob",
      headers: {
        ...(resolvedOrgId ? { "x-org-id": resolvedOrgId } : {}),
        "x-onchain-silent-error": "1",
      },
    });
    return res.data;
  },

  // Addresses that were ALREADY suppressed before this import and so were kept
  // out of it (distinct from rejected.csv, which is newly-suppressed bad rows).
  async downloadImportSuppressed(jobId: string, orgId?: string) {
    const resolvedOrgId = pickOrgId(orgId);
    const res = await apiClient.request<Blob>({
      method: "GET",
      url: `/audience/imports/${encodeURIComponent(jobId)}/suppressed.csv`,
      responseType: "blob",
      headers: {
        ...(resolvedOrgId ? { "x-org-id": resolvedOrgId } : {}),
        "x-onchain-silent-error": "1",
      },
    });
    return res.data;
  },
};

export const audienceKeys = {
  all: ["audience"] as const,
  overview: (orgId: string | null) =>
    [...audienceKeys.all, "overview", orgId] as const,
  // Under ["audience", "sync"], so invalidating syncs refreshes it too.
  latestSync: (orgId: string | null) =>
    [...audienceKeys.all, "sync", "latest", orgId] as const,
  /** Prefix of every contact-fields query, for invalidation. */
  contactFieldsAll: () => [...audienceKeys.all, "contact-fields"] as const,
  contactFields: (orgId: string | null) =>
    [...audienceKeys.contactFieldsAll(), orgId] as const,
  /** `GET /audience/segments`: the page size is part of the key. */
  segments: (orgId: string | null, params: AudienceSearchParams = {}) =>
    [...audienceKeys.all, "segments", "list", orgId, params] as const,
  tags: (orgId: string | null) => [...audienceKeys.all, "tags", orgId] as const,
  profileActivity: (
    orgId: string | null,
    profileId: string,
    params: ProfileActivityParams = {}
  ) =>
    [
      ...audienceKeys.all,
      "profile",
      profileId,
      "activity",
      orgId,
      params,
    ] as const,
  importJob: (orgId: string | null, jobId: string) =>
    [...audienceKeys.all, "imports", orgId, jobId] as const,
  exportJob: (orgId: string | null, jobId: string) =>
    [...audienceKeys.all, "exports", orgId, jobId] as const,
};

const resolveOrgId = (organizationId?: string | null) =>
  organizationId ?? getSelectedOrganizationId() ?? null;

/**
 * One endpoint, one key: `GET /audience/overview` is read by the audience page,
 * the campaign audience step and the home setup checklist. Derive with
 * `select`; patch with `setQueryData(audienceQueries.overview(orgId).queryKey)`.
 * Segments, tags, contact fields, profile activity and the import/export jobs
 * follow the same rule: every reader spreads its factory and shapes the data
 * with `select`.
 */
export const audienceQueries = {
  overview: (organizationId?: string | null) => {
    const orgId = resolveOrgId(organizationId);
    return queryOptions({
      queryKey: audienceKeys.overview(orgId),
      queryFn: () => audienceService.getOverview(orgId ?? undefined),
      retry: false,
      staleTime: 60_000,
    });
  },
  /** The latest wallet sync, `null` if the org never synced. */
  latestSync: (organizationId?: string | null) => {
    const orgId = resolveOrgId(organizationId);
    return queryOptions({
      queryKey: audienceKeys.latestSync(orgId),
      queryFn: () => audienceService.getLatestSync(orgId ?? undefined),
    });
  },
  /**
   * The org's contact-field definitions, `null` when the backend has no
   * `/contact-fields` route. Bounded by the 15s timeout and the query signal.
   */
  contactFields: (organizationId?: string | null) => {
    const orgId = resolveOrgId(organizationId);
    return queryOptions({
      queryKey: audienceKeys.contactFields(orgId),
      queryFn: ({ signal }) => contactFieldsService.list(signal),
      retry: false,
      staleTime: 60_000,
    });
  },
  /** Saved lists (`/audience/segments`), as an array. */
  segments: (params?: AudienceSearchParams, organizationId?: string | null) => {
    const orgId = resolveOrgId(organizationId);
    return queryOptions({
      queryKey: audienceKeys.segments(orgId, params),
      queryFn: () => audienceService.listSegments(params, orgId ?? undefined),
      retry: false,
      staleTime: 60_000,
    });
  },
  /** Every tag object, normalised from the array / `{ items }` / `{ data }` shapes. */
  tags: (organizationId?: string | null) => {
    const orgId = resolveOrgId(organizationId);
    return queryOptions({
      queryKey: audienceKeys.tags(orgId),
      queryFn: async () =>
        extractItems<AudienceTag>(
          await audienceService.listTags(orgId ?? undefined)
        ),
      retry: false,
      staleTime: 60_000,
    });
  },
  /** The page size is in the key: a different `limit` is a different page. */
  profileActivity: (
    profileId: string,
    params?: ProfileActivityParams,
    organizationId?: string | null
  ) => {
    const orgId = resolveOrgId(organizationId);
    return queryOptions({
      queryKey: audienceKeys.profileActivity(orgId, profileId, params),
      queryFn: () =>
        audienceService.getProfileActivity(
          profileId,
          params,
          orgId ?? undefined
        ),
      retry: false,
      staleTime: 60_000,
    });
  },
  /** Polling is each reader's `refetchInterval`; the key is shared. */
  importJob: (jobId: string, organizationId?: string | null) => {
    const orgId = resolveOrgId(organizationId);
    return queryOptions({
      queryKey: audienceKeys.importJob(orgId, jobId),
      queryFn: () => audienceService.getImportJob(jobId, orgId ?? undefined),
    });
  },
  exportJob: (jobId: string, organizationId?: string | null) => {
    const orgId = resolveOrgId(organizationId);
    return queryOptions({
      queryKey: audienceKeys.exportJob(orgId, jobId),
      queryFn: () => audienceService.getExportJob(jobId, orgId ?? undefined),
    });
  },
};
