"use client";

import { useQuery } from "@tanstack/react-query";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { connectionsQueries } from "../connections.queries";
import { isWaitingForPush, pushStatusFor } from "../utils/push-source-status";

/** While the dialog is open and nothing has arrived, look again this often so
 *  the first request shows without a reload. */
const WAITING_POLL_MS = 15_000;

export interface UsePushSourceStatusOptions {
  /** The catalog source the open dialog shows; it polls until a live
   *  request arrives. Omit for a plain read (the directory cards). */
  pollFor?: string;
}

/**
 * What each push source last sent. One read shared by the directory cards
 * and the connect dialog. `statuses` is undefined while loading and null when
 * the server has no route yet or the read failed: show nothing new then.
 */
export function usePushSourceStatus({
  pollFor,
}: UsePushSourceStatusOptions = {}) {
  const { organizationId } = useAccountOrg();
  const query = useQuery({
    ...connectionsQueries.pushSourceStatus(organizationId),
    enabled: Boolean(organizationId),
    refetchInterval: (q) =>
      pollFor &&
      q.state.data &&
      isWaitingForPush(pushStatusFor(q.state.data, pollFor))
        ? WAITING_POLL_MS
        : false,
  });
  return {
    statuses: query.error ? null : query.data,
  };
}
