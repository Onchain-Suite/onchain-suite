"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { audienceQueries } from "@/audience/audience.service";
import { TAGS_PER_PAGE } from "@/audience/constants/audience-tags";
import type { TagRowData } from "@/audience/types/audience-tags";
import {
  buildTagIdByName,
  buildTagMetaByName,
  formatUpdated,
  tagCountLabel,
  tagUpdatedLabel,
} from "@/audience/utils/audience-tags";

/**
 * Data behind the tags table: tag objects (id + count + updated), the fallback
 * per-tag counts, and the one visible page of formatted rows.
 */
export function useAudienceTagsData(tags: string[]) {
  const [requestedPage, setPage] = useState(1);
  const maxPage = Math.max(1, Math.ceil(tags.length / TAGS_PER_PAGE));
  const page = Math.min(requestedPage, maxPage);

  const tagObjectsQuery = useQuery(audienceQueries.tags());
  const countsQuery = useQuery({
    ...audienceQueries.tagCounts(tags),
    enabled: tags.length > 0,
  });

  const tagIdByName = useMemo(
    () => buildTagIdByName(tagObjectsQuery.data ?? []),
    [tagObjectsQuery.data]
  );
  const tagMetaByName = useMemo(
    () => buildTagMetaByName(tagObjectsQuery.data ?? []),
    [tagObjectsQuery.data]
  );

  const objectsLoading = tagObjectsQuery.isLoading;
  const countsLoading = countsQuery.isLoading || objectsLoading;
  const counts = countsQuery.data;
  const rows = useMemo<TagRowData[]>(
    () =>
      tags
        .slice((page - 1) * TAGS_PER_PAGE, page * TAGS_PER_PAGE)
        .map((tag) => {
          const meta = tagMetaByName.get(tag);
          const updated = formatUpdated(meta?.updatedAt);
          return {
            tag,
            countLabel: tagCountLabel(
              meta?.count,
              counts?.[tag],
              countsLoading
            ),
            updatedLabel: tagUpdatedLabel(updated, objectsLoading),
            updatedTitle: updated ? meta?.updatedAt : undefined,
          };
        }),
    [tags, page, tagMetaByName, counts, countsLoading, objectsLoading]
  );

  return { rows, page, setPage, tagIdByName };
}
