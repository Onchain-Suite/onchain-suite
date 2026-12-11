"use client";

import { useQuery } from "@tanstack/react-query";

import { analyticsQueries } from "../analytics.queries";
import type { BuiltInDashboardId } from "../contracts";
import { type GalleryStat, headlineFor } from "../utils/gallery";

interface GalleryCardNumbers {
  headline: GalleryStat[];
  trend: number[];
}

/**
 * The gallery's numbers for each default dashboard: its headline, and for
 * Growth the sends trend. Same query as Home's report line, so one request
 * serves both.
 */
export function useGalleryOverview(): (
  id: BuiltInDashboardId
) => GalleryCardNumbers {
  const overview = useQuery(analyticsQueries.dashboardOverview());
  const trend = (overview.data?.messagesSent.series ?? []).map((p) => p.value);
  return (id) => ({
    headline: headlineFor(id, overview.data),
    trend: id === "overview" ? trend : [],
  });
}
