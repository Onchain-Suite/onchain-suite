"use client";

import { useQueryState } from "nuqs";

import { querySurfaceParser } from "@/features/intelligence/constants/query";

/** The active QueryTab surface ("chat" | "sql"), kept in `?tab=`. */
export function useQuerySurface() {
  return useQueryState("tab", querySurfaceParser);
}
