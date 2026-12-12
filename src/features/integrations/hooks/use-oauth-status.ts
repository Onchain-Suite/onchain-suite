"use client";

import { useQuery } from "@tanstack/react-query";

import { connectionsQueries } from "../connections.queries";
import {
  type OauthAvailability,
  oauthAvailability,
} from "../utils/oauth-status";

export interface OauthAvailabilityState {
  isLoading: boolean;
  availability: OauthAvailability;
}

/**
 * Whether one OAuth provider can be connected on this server. A failed read or
 * an older server without the route reads as `unknown`, never as a block: the
 * connect button then works as it did before the status route existed.
 */
export function useOauthAvailability(
  orgId: string | null,
  connector: string
): OauthAvailabilityState {
  const query = useQuery({
    ...connectionsQueries.oauthStatus(orgId),
    enabled: Boolean(orgId),
  });
  return {
    isLoading: Boolean(orgId) && query.isLoading,
    availability: query.isError
      ? "unknown"
      : oauthAvailability(query.data, connector),
  };
}
