import { queryOptions } from "@tanstack/react-query";

import { emailSettingsService } from "./settings.service";
import { DeveloperApiError } from "@/integrations";

export const settingsKeys = {
  detail: (orgId: string | null) => ["emails-api", "settings", orgId] as const,
  simulator: (orgId: string | null) =>
    ["emails-api", "simulator", orgId] as const,
};

export const settingsQueries = {
  detail: (orgId: string | null) =>
    queryOptions({
      queryKey: settingsKeys.detail(orgId),
      enabled: Boolean(orgId),
      queryFn: ({ signal }) =>
        emailSettingsService.get(orgId ?? undefined, signal),
      retry: (count, err) =>
        !(
          err instanceof DeveloperApiError &&
          (err.status === 401 || err.status === 403 || err.status === 404)
        ) && count < 1,
    }),
  /** Draft T6. Enabled only once the capability probe found the route. */
  simulator: (orgId: string | null, enabled: boolean) =>
    queryOptions({
      queryKey: settingsKeys.simulator(orgId),
      enabled: Boolean(orgId) && enabled,
      queryFn: ({ signal }) =>
        emailSettingsService.simulator(orgId ?? undefined, signal),
      staleTime: Infinity,
      retry: false,
    }),
};
