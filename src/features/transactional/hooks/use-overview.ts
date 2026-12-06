"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { emailLogQueries } from "../emails.queries";
import { startOfLocalDay, summarizeToday } from "../utils/overview";

/**
 * Today's sends, from one page of the log created since the viewer's
 * midnight. The day is fixed when the page mounts, so the query key is
 * stable while it is open.
 */
export function useTodayOverview() {
  const { organizationId } = useAccountOrg();
  const since = useMemo(() => startOfLocalDay().toISOString(), []);
  const query = useQuery(emailLogQueries.today(organizationId, since));
  const summary = useMemo(
    () =>
      query.data ? summarizeToday(query.data.data, query.data.has_more) : null,
    [query.data]
  );
  return { ...query, summary, since, organizationId };
}
