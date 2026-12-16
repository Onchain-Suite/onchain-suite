"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";

import { appsQueries } from "../apps.queries";
import { isConnectable } from "../data/recipes/app-recipes";
import { connectorForApp } from "../data/recipes/lead-capture-recipes";
import type { AppRecipe } from "../types/app-recipe";
import type { SourceStatus } from "../types/sources";
import { findConnection } from "../utils/connections";
import { acuityStatusQuery } from "./use-acuity";
import { useConnections } from "./use-connections";
import { wordpressEndpointQuery } from "./use-wordpress";

/**
 * Each app's status for the Sources directory, on the same scale as a
 * source's: a coming-soon app is "soon", Google Lead Ads and WordPress are
 * connected once the workspace has their webhook endpoint, Acuity once its
 * status says so (none of the three is a saved connection), and the OAuth
 * apps (Meta Lead Ads and Calendly by their backend connector id) once a
 * connection is saved. Shares the connections read with `useSourceStatus`,
 * and the Acuity and WordPress reads with their panels.
 */
export function useAppStatus(): (recipe: AppRecipe) => SourceStatus {
  const { connections, canManage, organizationId } = useConnections();
  const leadAds = useQuery({
    ...appsQueries.leadAdsEndpoint(organizationId),
    enabled: canManage && Boolean(organizationId),
  });
  const acuity = useQuery({
    ...acuityStatusQuery(organizationId),
    enabled: canManage && Boolean(organizationId),
  });
  const wordpress = useQuery({
    ...wordpressEndpointQuery(organizationId),
    enabled: canManage && Boolean(organizationId),
  });
  const leadAdsReady = Boolean(leadAds.data);
  const acuityReady = acuity.data?.connected === true;
  const wordpressReady = Boolean(wordpress.data);

  return useCallback(
    (r: AppRecipe) => {
      if (!isConnectable(r)) return "soon";
      let connected: boolean;
      if (r.id === "google-lead-ads") connected = leadAdsReady;
      else if (r.id === "acuity") connected = acuityReady;
      else if (r.id === "wordpress") connected = wordpressReady;
      else
        connected = Boolean(findConnection(connections, connectorForApp(r.id)));
      return connected ? "connected" : "available";
    },
    [connections, leadAdsReady, acuityReady, wordpressReady]
  );
}
