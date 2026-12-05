"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { hasEntryFilterParams } from "@/features/automation/utils/entry-filters";

export type BuilderTab = "builder" | "stats";

/**
 * Which builder tab is showing. A shared link to filtered Stats (entry filter
 * params in the URL, see utils/entry-filters.ts) opens on Stats so the
 * recipient lands on what was shared, not the canvas. A new, unsaved flow has
 * no stats, so it always opens on the builder.
 */
export function useBuilderTab(isNew: boolean) {
  const linkedToStats = hasEntryFilterParams(useSearchParams()) && !isNew;
  return useState<BuilderTab>(linkedToStats ? "stats" : "builder");
}
