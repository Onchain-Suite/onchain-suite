"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { emailsService } from "../emails.service";
import {
  OVERVIEW_SAMPLE,
  overviewKeys,
  startOfLocalDay,
  summarizeToday,
} from "../utils/overview";
import { DeveloperApiError } from "@/features/integrations/developer.service";
import { useAccountOrg } from "@/features/settings/components/account/use-account-org";

/**
 * Today's sends, from one page of the log created since the viewer's
 * midnight. The day is fixed when the page mounts, so the query key is
 * stable while it is open.
 */
export function useTodayOverview() {
  const { organizationId } = useAccountOrg();
  const since = useMemo(() => startOfLocalDay().toISOString(), []);
  const query = useQuery({
    queryKey: overviewKeys.today(organizationId, since),
    enabled: Boolean(organizationId),
    queryFn: ({ signal }) =>
      emailsService.list(
        { created_after: since },
        null,
        organizationId ?? undefined,
        signal,
        OVERVIEW_SAMPLE
      ),
    retry: (count, err) =>
      !(err instanceof DeveloperApiError && err.status === 403) && count < 1,
  });
  const summary = useMemo(
    () =>
      query.data ? summarizeToday(query.data.data, query.data.has_more) : null,
    [query.data]
  );
  return { ...query, summary, since, organizationId };
}
