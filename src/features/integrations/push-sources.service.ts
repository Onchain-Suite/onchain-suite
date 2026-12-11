"use client";

import { integration, request } from "./connections.service";
import type { PushSourceStatus } from "./contracts";
import { ConnectionsError } from "./utils/connection-errors";
import { toPushSourceStatuses } from "./utils/push-source-status";

export type { PushSourceKey, PushSourceStatus } from "./contracts/push-sources";

const TIMEOUT_MS = 15_000;

/** A function, not a constant: computing it at import breaks tests that mock
 *  connections.service without `integration`. */
const statusUrl = () => integration("push-sources/status");

/**
 * What each push source (Segment, Zapier, the inbound webhook...) last sent
 * us. The envelope, the org header and error mapping come from the shared
 * `request`.
 */
export const pushSourcesService = {
  /** One entry per source that has had a request. Null when the server has
   *  no such route yet (a 404), so nothing new is shown. */
  async status(
    signal?: AbortSignal,
    orgId?: string
  ): Promise<PushSourceStatus[] | null> {
    try {
      const data = await request(
        { method: "GET", url: statusUrl(), signal, timeout: TIMEOUT_MS },
        orgId
      );
      return toPushSourceStatuses(data);
    } catch (e) {
      if (e instanceof ConnectionsError && e.status === 404) return null;
      throw e;
    }
  },
};
