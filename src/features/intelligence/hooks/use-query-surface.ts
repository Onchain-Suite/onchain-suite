"use client";

import { useQueryState } from "nuqs";

import { querySurfaceParser } from "@/intelligence/constants/query";

/** The active QueryTab surface ("chat" | "sql"), kept in `?tab=`. */
export function useQuerySurface() {
  return useQueryState("tab", querySurfaceParser);
}
