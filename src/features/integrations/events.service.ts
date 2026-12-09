"use client";

import { request } from "./connections.service";
import type { CatalogEnvironment, EventsCatalog } from "./contracts";
import { toEventsCatalog } from "./utils/events";

export type { CatalogEnvironment, EventsCatalog } from "./contracts/events";

/** Product events that arrived through the SDK or the events API. */
export const eventsService = {
  /**
   * `GET /events/catalog`, the last 30 days. `live` (the default) is what Loop
   * builders and Settings read; the Events tab asks for `all`, so a test
   * event shows up flagged instead of being invisible (backend #1146).
   */
  async catalog(
    orgId?: string,
    environment: CatalogEnvironment = "live"
  ): Promise<EventsCatalog> {
    const data = await request(
      {
        method: "GET",
        url: "/events/catalog",
        ...(environment === "live" ? {} : { params: { environment } }),
      },
      orgId
    );
    return toEventsCatalog(data);
  },
};
