"use client";

import { useQuery } from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import { useMemo } from "react";

import { breadcrumbsFor, type Crumb } from "../utils/breadcrumbs";
import { analyticsQueries } from "@/analytics";

/**
 * The trail for the page you are on. A dashboard's name is not in its address,
 * so on an analytics page the names come from the dashboard list the page
 * already loads (one shared request); no other page asks for it.
 */
export function useBreadcrumbs(): Crumb[] {
  const pathname = usePathname() ?? "/";
  const { data: names } = useQuery({
    ...analyticsQueries.dashboardList(),
    enabled: pathname.startsWith("/analytics/"),
    select: (list) =>
      Object.fromEntries(list.dashboards.map((d) => [d.id, d.name])),
  });
  return useMemo(() => breadcrumbsFor(pathname, names), [pathname, names]);
}
