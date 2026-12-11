"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { connectionsQueries } from "../connections.queries";
import type { DataSource, SourceStatus } from "../types/sources";
import { receivingPushSources } from "../utils/push-source-status";
import { sourceStatus } from "../utils/sources";
import { useConnections } from "./use-connections";
import { usePushSourceStatus } from "./use-push-source-status";
import { projectSettingsQueries } from "@/settings";

/**
 * Each source's live status for the directory: contracts from project
 * settings, connectors from the saved connections, indexer streams once any
 * provider has a webhook URL (sharing the connect dialog's cache), other push
 * sources once a live request has arrived; anything with no backend reads as
 * "soon".
 */
export function useSourceStatus(): (source: DataSource) => SourceStatus {
  const { organizationId } = useAccountOrg();
  const settingsQuery = useQuery({
    ...projectSettingsQueries.detail(organizationId),
    enabled: Boolean(organizationId),
  });
  const contractCount = settingsQuery.data?.contractAddresses?.length ?? 0;
  const { connections, canManage } = useConnections();
  const indexerQuery = useQuery({
    ...connectionsQueries.indexerEndpoints(organizationId),
    enabled: canManage && Boolean(organizationId),
  });
  const hasIndexer = (indexerQuery.data?.length ?? 0) > 0;
  const { statuses } = usePushSourceStatus();
  const pushConnected = useMemo(() => {
    const ids = receivingPushSources(statuses);
    if (hasIndexer) ids.add("indexer");
    return ids;
  }, [statuses, hasIndexer]);

  return useCallback(
    (s: DataSource) =>
      sourceStatus(s, connections, contractCount, pushConnected),
    [connections, contractCount, pushConnected]
  );
}
