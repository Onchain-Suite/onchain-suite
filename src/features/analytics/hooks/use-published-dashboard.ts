"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { analyticsQueries } from "../analytics.queries";
import { dashboardsApi } from "../dashboards.service";

/**
 * A published dashboard by its link token. Counts this open once per visit
 * (anonymous, never blocks the render, and safe under StrictMode's double
 * effect).
 */
export function usePublishedDashboard(token: string) {
  const query = useQuery(analyticsQueries.published(token));

  const recordedToken = useRef<string | null>(null);
  useEffect(() => {
    if (recordedToken.current === token) return;
    recordedToken.current = token;
    dashboardsApi.recordView(token).catch(() => {});
  }, [token]);

  return query;
}
