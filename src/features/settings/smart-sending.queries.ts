import { queryOptions } from "@tanstack/react-query";

import { smartSendingService } from "./smart-sending.service";

export const smartSendingKeys = {
  settings: () => ["organization", "settings", "smart-sending"] as const,
};

export const smartSendingQueries = {
  settings: () =>
    queryOptions({
      queryKey: smartSendingKeys.settings(),
      queryFn: () => smartSendingService.getSettings(),
    }),
};
