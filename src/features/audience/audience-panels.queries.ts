import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import { audienceKeys, type ProfilesPageParams } from "./audience.queries";
import { audienceImportsService } from "./audience-imports.service";
import { audienceProfileInsightsService } from "./audience-profile-insights.service";
import { audienceProfilesService } from "./audience-profiles.service";
import { audienceSegmentsService } from "./audience-segments.service";
import { audienceSuppressionsService } from "./audience-suppressions.service";
import { audienceSyncService } from "./audience-sync.service";
import { consentService } from "./consent.service";
import {
  JOB_POLL_INTERVAL_MS,
  PROFILES_INCLUDE,
} from "./constants/audience-page";
import {
  ADD_CONTACTS_LIMIT,
  PRESETS_CACHE_MS,
  SEGMENT_MEMBERS_PER_PAGE,
  SUPPRESSIONS_PAGE_SIZE,
} from "./constants/audience-panels";
import type { ExportRequestFilter, SegmentRules } from "./contracts";
import { exportRequestsService } from "./export-requests.service";
import {
  SegmentRulesError,
  segmentRulesService,
} from "./segment-rules.service";
import { normalizeProfilesPage } from "./utils/audience-page-contacts";
import { isSyncSettled } from "./utils/audience-page-totals";

/**
 * `queryOptions` for the audience page, contact slide-over, list detail,
 * import/export dialogs and rule builder. Keys live in `audienceKeys`
 * (`audience.queries.ts`); the org id is not in these keys because each
 * request resolves it inside its service, as before.
 */
export const audiencePanelQueries = {
  /**
   * Campaign contact picker. Returns the raw list response: the campaign
   * feature maps it with `select`, so the audience feature stays free of it.
   * `limit` is the caller's page size.
   */
  campaignContacts: (search: string, limit: number) =>
    queryOptions({
      queryKey: audienceKeys.campaignContacts(search),
      queryFn: () =>
        audienceProfilesService.listProfiles({
          page: 1,
          limit,
          ...(search ? { q: search } : {}),
        }),
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    }),

  /** One-row page; the caller reads `meta.totalItems` with `select`. */
  profilesCount: () =>
    queryOptions({
      queryKey: audienceKeys.profilesCount(),
      queryFn: () =>
        audienceProfilesService.listProfiles({ page: 1, limit: 1 }),
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 60_000,
    }),

  /** A sample page with wallets, attributes and tags; the caller summarises it with `select`. */
  campaignReachableCount: (limit: number) =>
    queryOptions({
      queryKey: audienceKeys.campaignReachableCount(),
      queryFn: () =>
        audienceProfilesService.listProfiles({
          page: 1,
          limit,
          include: "wallets,attributes,tags",
        }),
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 60_000,
    }),

  /** One server page of contacts. Under `profilesAll()` so profile invalidation reaches it. */
  profilesPage: (params: ProfilesPageParams) =>
    queryOptions({
      queryKey: audienceKeys.profilesPage(params),
      queryFn: async () =>
        normalizeProfilesPage(
          await audienceProfilesService.listProfiles({
            page: params.page,
            limit: params.limit,
            include: PROFILES_INCLUDE,
            ...(params.sortDir
              ? { sort: "portfolioValueUsd", direction: params.sortDir }
              : {}),
          })
        ),
      placeholderData: keepPreviousData,
      retry: false,
      refetchOnWindowFocus: false,
    }),

  /** Polls `GET /audience/sync` for one job until it completes or fails. */
  syncJob: (jobId: string | null) =>
    queryOptions({
      queryKey: audienceKeys.syncJob(jobId),
      enabled: Boolean(jobId),
      retry: false,
      refetchOnWindowFocus: false,
      queryFn: () => audienceSyncService.getSyncStatus(jobId ?? undefined),
      refetchInterval: (q) =>
        isSyncSettled(String(q.state.data?.state ?? ""))
          ? false
          : JOB_POLL_INTERVAL_MS,
    }),

  /** Holdings for one wallet, keyed by the lowercased address. */
  walletOnchainSummary: (wallet: string) =>
    queryOptions({
      queryKey: audienceKeys.walletOnchainSummary(wallet.toLowerCase()),
      queryFn: () => audienceProfilesService.getWalletOnchainSummary([wallet]),
      enabled: wallet.length > 0,
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60_000,
    }),

  suppressions: (page: number) =>
    queryOptions({
      queryKey: audienceKeys.suppressions({
        page,
        limit: SUPPRESSIONS_PAGE_SIZE,
      }),
      queryFn: () =>
        audienceSuppressionsService.listSuppressions({
          page,
          limit: SUPPRESSIONS_PAGE_SIZE,
        }),
      retry: false,
      refetchOnWindowFocus: false,
    }),

  /** One page of a list's members, paginated at the source. */
  segmentMembers: (segmentId: string, page: number) =>
    queryOptions({
      queryKey: audienceKeys.segmentMembers(segmentId, page),
      queryFn: () =>
        audienceSegmentsService.getSegment(segmentId, {
          page,
          limit: SEGMENT_MEMBERS_PER_PAGE,
        }),
      placeholderData: keepPreviousData,
      retry: false,
      refetchOnWindowFocus: false,
    }),

  /** Contact search of the "Add contacts" dialog; aborts with the key. */
  addContacts: (search: string) =>
    queryOptions({
      queryKey: audienceKeys.addContacts(search),
      queryFn: ({ signal }) =>
        audienceProfilesService.listProfiles(
          { q: search || undefined, limit: ADD_CONTACTS_LIMIT },
          undefined,
          { signal }
        ),
      placeholderData: keepPreviousData,
      retry: false,
      refetchOnWindowFocus: false,
    }),

  profileHealth: (profileId: string) =>
    queryOptions({
      queryKey: audienceKeys.profileHealth(profileId),
      queryFn: () => audienceProfileInsightsService.getProfileHealth(profileId),
      enabled: profileId.length > 0,
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 60_000,
    }),

  profileConsent: (profileId: string) =>
    queryOptions({
      queryKey: audienceKeys.profileConsent(profileId),
      queryFn: () => consentService.getProfileConsent(profileId),
      enabled: profileId.length > 0,
      retry: false,
      staleTime: 60_000,
    }),

  /** `jobId` null keeps the query disabled (dialog closed). */
  importReport: (jobId: string | null) =>
    queryOptions({
      queryKey: audienceKeys.importReport(jobId),
      enabled: jobId !== null,
      retry: false,
      refetchOnWindowFocus: false,
      queryFn: () => audienceImportsService.getImportReport(jobId as string),
    }),

  importPresets: () =>
    queryOptions({
      queryKey: audienceKeys.importPresets(),
      queryFn: () => audienceImportsService.listImportPresets(),
      staleTime: PRESETS_CACHE_MS,
      gcTime: PRESETS_CACHE_MS,
    }),

  exportRequests: (filter: ExportRequestFilter) =>
    queryOptions({
      queryKey: audienceKeys.exportRequests(filter),
      queryFn: () => exportRequestsService.list(filter),
      retry: false,
      staleTime: 15_000,
    }),

  /** Live count for draft rules; `rulesKey` is the JSON of the settled rules. */
  segmentRulesPreview: (rulesKey: string) =>
    queryOptions({
      queryKey: audienceKeys.segmentRulesPreview(rulesKey),
      queryFn: ({ signal }) =>
        segmentRulesService.preview(
          { rules: JSON.parse(rulesKey) as SegmentRules | null },
          signal
        ),
      placeholderData: keepPreviousData,
      retry: false,
      staleTime: 30_000,
    }),

  /** False after a 404 (a backend without rule-based lists). */
  segmentRulesSupported: () =>
    queryOptions({
      queryKey: audienceKeys.segmentRulesSupported(),
      queryFn: async ({ signal }) => {
        try {
          await segmentRulesService.preview({}, signal);
          return true;
        } catch (e) {
          return !(e instanceof SegmentRulesError && e.info.status === 404);
        }
      },
      retry: false,
      staleTime: 10 * 60_000,
    }),
};
