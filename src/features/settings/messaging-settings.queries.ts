import { queryOptions } from "@tanstack/react-query";

import { messagingSettingsService } from "./messaging-settings.service";

export const messagingSettingsKeys = {
  ai: () => ["organization", "settings", "ai"] as const,
  frequencyCap: () => ["organization", "settings", "frequency-cap"] as const,
};

export const messagingSettingsQueries = {
  ai: () =>
    queryOptions({
      queryKey: messagingSettingsKeys.ai(),
      queryFn: () => messagingSettingsService.getAi(),
    }),
  frequencyCap: () =>
    queryOptions({
      queryKey: messagingSettingsKeys.frequencyCap(),
      queryFn: () => messagingSettingsService.getFrequencyCap(),
    }),
};
