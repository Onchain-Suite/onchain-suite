"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef } from "react";

import { authClient } from "@/lib/auth-client";
import { getCookieValue, ORG_SELECTION_COOKIE } from "@/lib/utils";

import { INAPP_STATUS_POLL_MS } from "@/settings/constants/inapp-settings";
import { inAppQueries } from "@/settings/inapp.service";
import { inAppProxyRequest } from "@/settings/inapp-proxy.service";
import { resolveInAppOrgId } from "@/settings/utils/inapp-settings-format";
import {
  normalizeInAppOrigins,
  normalizeInAppStatus,
} from "@/settings/utils/inapp-status";

/** Org, status (polled) and origins for the in-app integration panel. */
export const useInAppSettingsData = () => {
  const { data: session } = authClient.useSession();
  const orgId = resolveInAppOrgId(
    session,
    getCookieValue(ORG_SELECTION_COOKIE)
  );

  const statusQuery = useQuery({
    ...inAppQueries.status(orgId),
    enabled: Boolean(orgId),
    // Same key and normalized shape as every other reader; this card reads
    // through the Next proxy (which also carries the secret-key listing).
    queryFn: async () =>
      normalizeInAppStatus(
        await inAppProxyRequest({
          url: "/api/v1/integrations/inapp/status",
          method: "GET",
          orgId: orgId ?? "",
        })
      ),
    // Poll so the connected indicator reflects live sessions.
    refetchInterval: INAPP_STATUS_POLL_MS,
  });

  const originsQuery = useQuery({
    ...inAppQueries.origins(orgId),
    enabled: Boolean(orgId),
    queryFn: async () =>
      normalizeInAppOrigins(
        await inAppProxyRequest({
          url: "/api/v1/integrations/inapp/origins",
          method: "GET",
          orgId: orgId ?? "",
        })
      ),
  });

  const status = useMemo(
    () => statusQuery.data ?? normalizeInAppStatus(null),
    [statusQuery.data]
  );
  const origins = useMemo(() => originsQuery.data ?? [], [originsQuery.data]);

  // One retry when the first successful read has no publishable keys.
  const hasRetriedStatusRef = useRef(false);
  useEffect(() => {
    if (!orgId) return;
    if (statusQuery.isLoading || statusQuery.isError) return;
    if (!statusQuery.isSuccess) return;
    if (hasRetriedStatusRef.current) return;
    if (status.publishableKeys.production || status.publishableKeys.test)
      return;
    hasRetriedStatusRef.current = true;
    statusQuery.refetch().catch(() => undefined);
  }, [
    orgId,
    status.publishableKeys.production,
    status.publishableKeys.test,
    statusQuery,
  ]);

  return { orgId, statusQuery, originsQuery, status, origins };
};
