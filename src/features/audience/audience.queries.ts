import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import { getSelectedOrganizationId } from "@/lib/utils";

import { audienceExportsService } from "./audience-exports.service";
import { audienceImportsService } from "./audience-imports.service";
import { audienceProfileInsightsService } from "./audience-profile-insights.service";
import { audienceProfilesService } from "./audience-profiles.service";
import { extractItems } from "./audience-request";
import { audienceSegmentsService } from "./audience-segments.service";
import { audienceSyncService } from "./audience-sync.service";
import { audienceTagsService } from "./audience-tags.service";
import {
  TAG_COUNTS_CAP,
  TAG_MEMBERS_INCLUDE,
  TAG_MEMBERS_PER_PAGE,
} from "./constants/audience-tags";
import { contactFieldsService } from "./contact-fields.service";
import type {
  AudienceSearchParams,
  AudienceTag,
  ExportRequestFilter,
  ProfileActivityParams,
} from "./contracts";
import type { ContactSortDir } from "./types/audience-page";
import { totalFromMeta } from "./utils/audience-tags";

/** Params of one contacts-table page (part of its key). */
export interface ProfilesPageParams {
  page: number;
  limit: number;
  sortDir: ContactSortDir | null;
}

/** Params of one suppressions page (part of its key). */
export interface SuppressionsKeyParams {
  page: number;
  limit: number;
}

export const audienceKeys = {
  all: ["audience"] as const,
  /** Prefix of every contacts-table page query. */
  profilesAll: () => [...audienceKeys.all, "profiles"] as const,
  /** One server page of contacts; `params` is part of the key. */
  profilesPage: (params: ProfilesPageParams) =>
    [...audienceKeys.profilesAll(), params] as const,
  /** The campaign contact picker's search results (a `profilesAll()` child). */
  campaignContacts: (search: string) =>
    [...audienceKeys.profilesAll(), "campaign-contacts", search] as const,
  /** One-row `listProfiles` read for the total contact count. */
  profilesCount: () => [...audienceKeys.profilesAll(), "count"] as const,
  campaignReachableCount: () =>
    [...audienceKeys.all, "campaign-reachable-count"] as const,
  overviewAll: () => [...audienceKeys.all, "overview"] as const,
  segmentsAll: () => [...audienceKeys.all, "segments"] as const,
  tagsAll: () => [...audienceKeys.all, "tags"] as const,
  /** Prefix of every sync query (the latest sync and each polled job). */
  syncAll: () => [...audienceKeys.all, "sync"] as const,
  syncJob: (jobId: string | null) =>
    [...audienceKeys.syncAll(), jobId] as const,
  walletOnchainSummary: (walletKey: string) =>
    [...audienceKeys.all, "wallet-onchain-summary", "one", walletKey] as const,
  suppressionsAll: () => [...audienceKeys.all, "suppressions"] as const,
  suppressions: (params: SuppressionsKeyParams) =>
    [...audienceKeys.suppressionsAll(), params] as const,
  /** Prefix of one list's member pages, for invalidation. */
  segmentMembersAll: (segmentId: string) =>
    [...audienceKeys.all, "segment-members", segmentId] as const,
  segmentMembers: (segmentId: string, page: number) =>
    [...audienceKeys.segmentMembersAll(segmentId), page] as const,
  addContacts: (search: string) =>
    [...audienceKeys.all, "add-contacts", search] as const,
  profileHealth: (profileId: string) =>
    [...audienceKeys.all, "profile-health", profileId] as const,
  profileConsent: (profileId: string) =>
    [...audienceKeys.all, "profile-consent", profileId] as const,
  importReport: (jobId: string | null) =>
    [...audienceKeys.all, "import-report", jobId] as const,
  importPresets: () => [...audienceKeys.all, "imports", "presets"] as const,
  exportRequestsAll: () => [...audienceKeys.all, "export-requests"] as const,
  exportRequests: (filter: ExportRequestFilter) =>
    [...audienceKeys.exportRequestsAll(), filter] as const,
  segmentRulesPreview: (rulesKey: string) =>
    [...audienceKeys.all, "segment-rules", "preview", rulesKey] as const,
  segmentRulesSupported: () =>
    [...audienceKeys.all, "segment-rules", "supported"] as const,
  /** Prefix of every per-tag count query, for invalidation. */
  tagCountsAll: () => [...audienceKeys.all, "tag-counts"] as const,
  tagCounts: (tags: readonly string[]) =>
    [...audienceKeys.tagCountsAll(), tags] as const,
  tagMembers: (tag: string | null, page: number) =>
    [...audienceKeys.all, "tag-members", tag, page] as const,
  overview: (orgId: string | null) =>
    [...audienceKeys.overviewAll(), orgId] as const,
  // Under ["audience", "sync"], so invalidating syncs refreshes it too.
  latestSync: (orgId: string | null) =>
    [...audienceKeys.syncAll(), "latest", orgId] as const,
  /** Prefix of every contact-fields query, for invalidation. */
  contactFieldsAll: () => [...audienceKeys.all, "contact-fields"] as const,
  contactFields: (orgId: string | null) =>
    [...audienceKeys.contactFieldsAll(), orgId] as const,
  /** `GET /audience/segments`: the page size is part of the key. */
  segments: (orgId: string | null, params: AudienceSearchParams = {}) =>
    [...audienceKeys.segmentsAll(), "list", orgId, params] as const,
  tags: (orgId: string | null) => [...audienceKeys.tagsAll(), orgId] as const,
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
/** Per-tag contact counts via `listProfiles({ tag }).meta`; null = unknown. */
async function fetchTagCounts(tags: readonly string[]) {
  const entries = await Promise.all(
    tags.slice(0, TAG_COUNTS_CAP).map(async (tag) => {
      try {
        const res = await audienceProfilesService.listProfiles({
          tag,
          limit: 1,
        });
        return [tag, totalFromMeta(res)] as const;
      } catch {
        return [tag, null] as const;
      }
    })
  );
  return Object.fromEntries(entries) as Record<string, number | null>;
}

export const audienceQueries = {
  /** Contact counts for the tags table (first TAG_COUNTS_CAP tags). */
  tagCounts: (tags: readonly string[]) =>
    queryOptions({
      queryKey: audienceKeys.tagCounts(tags),
      queryFn: () => fetchTagCounts(tags),
      retry: false,
    }),

  /** One page of the contacts carrying `tag`, paginated at the source. */
  tagMembers: (tag: string, page: number) =>
    queryOptions({
      queryKey: audienceKeys.tagMembers(tag, page),
      queryFn: () =>
        audienceProfilesService.listProfiles({
          tag,
          page,
          limit: TAG_MEMBERS_PER_PAGE,
          include: TAG_MEMBERS_INCLUDE,
        }),
      retry: false,
      placeholderData: keepPreviousData,
    }),

  overview: (organizationId?: string | null) => {
    const orgId = resolveOrgId(organizationId);
    return queryOptions({
      queryKey: audienceKeys.overview(orgId),
      queryFn: () => audienceProfilesService.getOverview(orgId ?? undefined),
      retry: false,
      staleTime: 60_000,
    });
  },
  /** The latest wallet sync, `null` if the org never synced. */
  latestSync: (organizationId?: string | null) => {
    const orgId = resolveOrgId(organizationId);
    return queryOptions({
      queryKey: audienceKeys.latestSync(orgId),
      queryFn: () => audienceSyncService.getLatestSync(orgId ?? undefined),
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
      queryFn: () =>
        audienceSegmentsService.listSegments(params, orgId ?? undefined),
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
          await audienceTagsService.listTags(orgId ?? undefined)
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
        audienceProfileInsightsService.getProfileActivity(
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
      queryFn: () =>
        audienceImportsService.getImportJob(jobId, orgId ?? undefined),
    });
  },
  exportJob: (jobId: string, organizationId?: string | null) => {
    const orgId = resolveOrgId(organizationId);
    return queryOptions({
      queryKey: audienceKeys.exportJob(orgId, jobId),
      queryFn: () =>
        audienceExportsService.getExportJob(jobId, orgId ?? undefined),
    });
  },
};
