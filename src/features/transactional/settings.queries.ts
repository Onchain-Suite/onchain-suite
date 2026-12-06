import { queryOptions } from "@tanstack/react-query";

import { emailSettingsService } from "./settings.service";
import { DeveloperApiError } from "@/integrations";

export const settingsKeys = {
  detail: (orgId: string | null) => ["emails-api", "settings", orgId] as const,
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
};
