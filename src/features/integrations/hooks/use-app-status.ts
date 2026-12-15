"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";

import { appsQueries } from "../apps.queries";
import { isConnectable } from "../data/recipes/app-recipes";
import { connectorForApp } from "../data/recipes/lead-capture-recipes";
import type { AppRecipe } from "../types/app-recipe";
import type { SourceStatus } from "../types/sources";
import { findConnection } from "../utils/connections";
import { useConnections } from "./use-connections";

/**
 * Each app's status for the Sources directory, on the same scale as a
 * source's: a coming-soon app is "soon", Google Lead Ads is connected once
 * the workspace has its webhook endpoint, and the OAuth apps (Meta Lead Ads
 * and Calendly by their backend connector id) once a connection is saved. Shares the connections read with `useSourceStatus`.
 */
export function useAppStatus(): (recipe: AppRecipe) => SourceStatus {
  const { connections, canManage, organizationId } = useConnections();
  const leadAds = useQuery({
    ...appsQueries.leadAdsEndpoint(organizationId),
    enabled: canManage && Boolean(organizationId),
  });
  const leadAdsReady = Boolean(leadAds.data);

  return useCallback(
    (r: AppRecipe) => {
      if (!isConnectable(r)) return "soon";
      const connected =
        r.id === "google-lead-ads"
          ? leadAdsReady
          : Boolean(findConnection(connections, connectorForApp(r.id)));
      return connected ? "connected" : "available";
    },
    [connections, leadAdsReady]
  );
}
