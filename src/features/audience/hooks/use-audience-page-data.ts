"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { audienceQueries } from "../audience.service";
import { segmentItems } from "../components/audience-segments-tab";
import { LISTS_QUERY_PARAMS } from "../constants/audience-page";
import type { ContactSortDir } from "../types/audience-page";
import {
  handPickedListSegments,
  listBackingTagIds,
  toTagRefs,
  userTagNames,
  visibleListSegments,
} from "../utils/audience-page-segments";
import {
  finiteNumber,
  resolveContactTotals,
} from "../utils/audience-page-totals";
import { toContactRow } from "../utils/contact-row";
import { useAudiencePageProfiles } from "./use-audience-page-profiles";
import { useContactFields } from "./use-contact-fields";
import { intelligenceQueries } from "@/intelligence";

interface UseAudiencePageDataParams {
  page: number;
  pageSize: number;
  sortDir: ContactSortDir | null;
}

/** Server state for the Audience page, and the values derived from it. */
export function useAudiencePageData({
  page,
  pageSize,
  sortDir,
}: UseAudiencePageDataParams) {
  const { organizationId } = useAccountOrg();

  const overviewQuery = useQuery({
    ...audienceQueries.overview(organizationId),
    enabled: Boolean(organizationId),
  });
  const profilesQuery = useAudiencePageProfiles({
    page,
    limit: pageSize,
    sortDir,
  });
  // Keep the id too: a list is a tag-backed segment, and its backing tag is
  // excluded from the Tags tab by id (see `availableTags`).
  const tagsQuery = useQuery({
    ...audienceQueries.tags(),
    select: toTagRefs,
  });
  const segmentsQuery = useQuery(audienceQueries.segments(LISTS_QUERY_PARAMS));
  // Dynamic (rule-based) segments live in Intelligence; fetched here so the tab
  // bar can show a count (React Query dedupes the key with the tab body).
  const intelSegmentsQuery = useQuery(intelligenceQueries.segmentList());
  const dynamicSegmentCount = intelSegmentsQuery.data
    ? segmentItems(intelSegmentsQuery.data).length
    : undefined;

  // Field columns hide entirely when the backend has no contact fields (404).
  const { fields: contactFields } = useContactFields();
  const tableFieldColumns = useMemo(
    () => contactFields.filter((f) => f.showInTable),
    [contactFields]
  );

  const profileItems = profilesQuery.data?.items;
  const rows = useMemo(
    () => (profileItems ?? []).map(toContactRow),
    [profileItems]
  );
  // The current page's profiles by id, so a row click can hand the full profile
  // to the slide-in without another fetch.
  const profileById = useMemo(
    () => new Map((profileItems ?? []).map((p) => [p.id, p])),
    [profileItems]
  );

  const overview = overviewQuery.data;
  const totals = resolveContactTotals({
    meta: profilesQuery.data?.meta,
    overview,
    rowCount: rows.length,
    pageSize,
  });

  // The suppression list is materialized server-side as a system segment + a
  // `suppressed-email` tag. It lives in the Suppressed tab only.
  const segments = useMemo(
    () => visibleListSegments(segmentsQuery.data ?? []),
    [segmentsQuery.data]
  );
  const handPickedSegments = useMemo(
    () => handPickedListSegments(segments),
    [segments]
  );
  const availableTags = useMemo(
    () => userTagNames(tagsQuery.data ?? [], listBackingTagIds(segments)),
    [tagsQuery.data, segments]
  );

  return {
    organizationId,
    overview,
    overviewLoading: overviewQuery.isLoading,
    profilesLoading: profilesQuery.isLoading,
    profilesError: profilesQuery.isError,
    rows,
    profileById,
    tableFieldColumns,
    ...totals,
    // Reachability counts come only from the overview endpoint; when absent the
    // sentence leaves them out, never a fabricated value.
    emailReachable: finiteNumber(overview?.emailReachable),
    pushReachable: finiteNumber(overview?.pushReachable),
    suppressed: finiteNumber(overview?.suppressed),
    dynamicSegmentCount,
    segments,
    handPickedSegments,
    availableTags,
  };
}

export type AudiencePageData = ReturnType<typeof useAudiencePageData>;
