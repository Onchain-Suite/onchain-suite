"use client";

import { integration, request } from "./connections.service";
import type {
  MigrateDiscovery,
  MigratePreview,
  MigrateSettings,
} from "./contracts";
import type { MigrateSettingsRead } from "./types/migrate-setup";
import { ConnectionsError } from "./utils/connection-errors";
import {
  toDiscovery,
  toPreview,
  toSettingsRead,
} from "./utils/migrate-setup-wire";

export type * from "./contracts/migrate-setup";

/** Discover reads the source tool live; give it longer than a plain read. */
const DISCOVER_TIMEOUT_MS = 30_000;
const READ_TIMEOUT_MS = 15_000;
/** Preview reads the first rows from the source tool. */
const PREVIEW_TIMEOUT_MS = 30_000;

const route = (connector: string, path: string) =>
  integration(`migrate/${encodeURIComponent(connector)}/${path}`);

/** A 404 means this server has no setup for the connector yet. */
const isNotFound = (e: unknown) =>
  e instanceof ConnectionsError && e.status === 404;

/**
 * Migrate setup (docs/backend.md, 2026-12-12): what a connected source holds,
 * the import settings saved for it, and a preview of the first rows. The
 * `{ success, data }` envelope is unwrapped once, in `request`.
 */
export const migrateSetupService = {
  /** Null on a 404: setup is not available for this connector yet. */
  async discover(
    connector: string,
    signal?: AbortSignal,
    orgId?: string
  ): Promise<MigrateDiscovery | null> {
    try {
      const data = await request(
        {
          method: "GET",
          url: route(connector, "discover"),
          signal,
          timeout: DISCOVER_TIMEOUT_MS,
        },
        orgId
      );
      return toDiscovery(data);
    } catch (e) {
      if (isNotFound(e)) return null;
      throw e;
    }
  },

  /** Null on a 404, or when the body is not settings. */
  async settings(
    connector: string,
    signal?: AbortSignal,
    orgId?: string
  ): Promise<MigrateSettingsRead | null> {
    try {
      const data = await request(
        {
          method: "GET",
          url: route(connector, "settings"),
          signal,
          timeout: READ_TIMEOUT_MS,
        },
        orgId
      );
      return toSettingsRead(data);
    } catch (e) {
      if (isNotFound(e)) return null;
      throw e;
    }
  },

  /** OWNER/ADMIN only. Answers with the settings as saved. Send a full
   *  `fieldMap`, never an empty one (see the contract). */
  async saveSettings(
    connector: string,
    settings: MigrateSettings,
    orgId?: string
  ): Promise<MigrateSettingsRead> {
    const data = await request(
      {
        method: "PUT",
        url: route(connector, "settings"),
        data: settings,
        timeout: READ_TIMEOUT_MS,
      },
      orgId
    );
    return (
      toSettingsRead(data) ?? {
        ...settings,
        saved: true,
        updatedAt: new Date().toISOString(),
      }
    );
  },

  async preview(
    connector: string,
    settings: MigrateSettings,
    signal?: AbortSignal,
    orgId?: string
  ): Promise<MigratePreview> {
    const data = await request(
      {
        method: "POST",
        url: route(connector, "preview"),
        data: settings,
        signal,
        timeout: PREVIEW_TIMEOUT_MS,
      },
      orgId
    );
    return toPreview(data);
  },
};
