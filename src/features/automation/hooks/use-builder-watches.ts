"use client";

import { useQuery } from "@tanstack/react-query";

import { automationBuilderQueries } from "@/automation/automation-builder.queries";

/**
 * What the automation is subscribed to RIGHT NOW. Only meaningful once it is
 * live, and it is the ONLY place a watch the reconciler later marked `failed`
 * shows up - a clean publish says nothing about the days after it.
 */
export function useBuilderWatches(
  automationId: string,
  isNew: boolean,
  status: string
) {
  return useQuery({
    ...automationBuilderQueries.watches(automationId),
    enabled:
      !isNew &&
      status === "active" &&
      typeof automationId === "string" &&
      automationId.length > 0,
  });
}
