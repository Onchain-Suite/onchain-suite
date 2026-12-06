import { queryOptions } from "@tanstack/react-query";

import { request } from "../dm-send/dm-send.service";
import { toDiscordServers } from "./discord-servers";

export const discordServersKeys = {
  list: () => ["discord", "servers"] as const,
};

export const discordServersQueries = {
  /** The bot's servers, channels and roles; a failed read is not retried. */
  list: () =>
    queryOptions({
      queryKey: discordServersKeys.list(),
      queryFn: async () =>
        toDiscordServers(
          await request({
            method: "GET",
            url: "/organization/integrations/discord/servers",
          })
        ),
      retry: false,
      staleTime: 60_000,
    }),
};
