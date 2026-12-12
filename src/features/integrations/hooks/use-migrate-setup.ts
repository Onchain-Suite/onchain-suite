"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import type {
  MigrateDiscovery,
  MigratePreview,
  MigrateSettings,
} from "../contracts";
import { migrateSetupService } from "../migrate-setup.service";
import type { MigrateSettingsRead } from "../types/migrate-setup";

export const migrateSetupKeys = {
  all: (connector: string) => ["integrations", "migrate", connector] as const,
  discover: (connector: string) =>
    ["integrations", "migrate", connector, "discover"] as const,
  settings: (connector: string) =>
    ["integrations", "migrate", connector, "settings"] as const,
  preview: (connector: string, settings: MigrateSettings) =>
    ["integrations", "migrate", connector, "preview", settings] as const,
};

/** What a source holds changes slowly; a dialog reopened soon reuses it. */
const DISCOVER_STALE_MS = 5 * 60_000;

export interface MigrateSetupState {
  isLoading: boolean;
  /** The server has no setup for this connector (a 404): one-click only. */
  unavailable: boolean;
  discovery: MigrateDiscovery | null;
  /** The settings the server holds: saved ones, or its defaults with
   *  `saved: false`. */
  stored: MigrateSettingsRead | null;
  error: string | null;
  retry: () => void;
}

/**
 * A connected source's setup: discover and the saved settings, read in
 * parallel. `enabled` is false for a connector with no setup, so nothing is
 * asked of the server for it.
 */
export function useMigrateSetup(
  connector: string,
  enabled: boolean
): MigrateSetupState {
  const { organizationId } = useAccountOrg();
  const on = enabled && Boolean(organizationId);
  const orgId = organizationId ?? undefined;

  const discover = useQuery({
    queryKey: migrateSetupKeys.discover(connector),
    queryFn: ({ signal }) =>
      migrateSetupService.discover(connector, signal, orgId),
    enabled: on,
    retry: false,
    staleTime: DISCOVER_STALE_MS,
  });
  const settings = useQuery({
    queryKey: migrateSetupKeys.settings(connector),
    queryFn: ({ signal }) =>
      migrateSetupService.settings(connector, signal, orgId),
    enabled: on,
    retry: false,
    staleTime: 60_000,
  });

  const failed = discover.error ?? settings.error;
  return {
    isLoading: on && (discover.isLoading || settings.isLoading),
    unavailable: discover.data === null || settings.data === null,
    discovery: discover.data ?? null,
    stored: settings.data ?? null,
    error: failed ? failed.message : null,
    retry: () => {
      if (discover.isError) discover.refetch();
      if (settings.isError) settings.refetch();
    },
  };
}

/** Save settings; the answer becomes the cached settings at once. */
export function useSaveMigrateSettings(connector: string) {
  const { organizationId } = useAccountOrg();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (settings: MigrateSettings) =>
      migrateSetupService.saveSettings(
        connector,
        settings,
        organizationId ?? undefined
      ),
    onSuccess: (saved) => {
      qc.setQueryData(migrateSetupKeys.settings(connector), saved);
    },
  });
}

/** The first rows the settings would bring in. Read when shown. The key
 *  leaves out the schedule, which does not change who comes across. */
export function useMigratePreview(
  connector: string,
  settings: MigrateSettings,
  enabled: boolean
) {
  const { organizationId } = useAccountOrg();
  return useQuery<MigratePreview>({
    queryKey: migrateSetupKeys.preview(connector, {
      ...settings,
      schedule: "once",
    }),
    queryFn: ({ signal }) =>
      migrateSetupService.preview(
        connector,
        settings,
        signal,
        organizationId ?? undefined
      ),
    enabled: enabled && Boolean(organizationId),
    retry: false,
    staleTime: 60_000,
  });
}
