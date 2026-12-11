"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { connectionsQueries } from "../connections.queries";
import type { DataSource, SourceStatus } from "../types/sources";
import { sourceStatus } from "../utils/sources";
import { useConnections } from "./use-connections";
import { projectSettingsQueries } from "@/settings";

const NONE: ReadonlySet<string> = new Set();
const INDEXER_ONLY: ReadonlySet<string> = new Set(["indexer"]);

/**
 * Each source's live status for the directory: contracts from project
 * settings, connectors from the saved connections, indexer streams once any
 * provider has a webhook URL (sharing the connect dialog's cache); anything
 * with no backend reads as "soon".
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
  const pushConnected =
    (indexerQuery.data?.length ?? 0) > 0 ? INDEXER_ONLY : NONE;

  return useCallback(
    (s: DataSource) =>
      sourceStatus(s, connections, contractCount, pushConnected),
    [connections, contractCount, pushConnected]
  );
}
