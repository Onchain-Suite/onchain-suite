"use client";

import { useQuery } from "@tanstack/react-query";

import { analyticsQueries } from "../analytics.queries";
import type { Catalog, CatalogItem, MetricId } from "../contracts";

/** The data points a chart can show, with what this workspace still lacks. */
export function useCatalog() {
  return useQuery(analyticsQueries.catalog());
}

export function catalogItem(
  catalog: Catalog | undefined,
  id: MetricId
): CatalogItem | undefined {
  return catalog?.items.find((i) => i.id === id);
}
