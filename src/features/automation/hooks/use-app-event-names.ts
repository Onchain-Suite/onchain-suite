"use client";

import { useQuery } from "@tanstack/react-query";

import { automationBuilderQueries } from "@/automation/automation-builder.queries";

/**
 * The org's own app-event names (`GET /events/catalog`, the last 30 days).
 * Shares its key with the builder's trigger picker and `useConditionCatalog`,
 * so any number of pickers cost one request. A failed read (or an older
 * backend) is an empty list: the pickers still take a typed name.
 */
export function useAppEventNames(): string[] {
  const query = useQuery(automationBuilderQueries.eventsCatalog());
  return query.data ?? [];
}
