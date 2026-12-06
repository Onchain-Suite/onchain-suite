import { isJsonObject } from "@/lib/utils";

export interface DiscordChannel {
  id: string;
  name: string;
  announcement: boolean;
}

export interface DiscordRole {
  id: string;
  name: string;
  mentionable: boolean;
}

export interface DiscordServer {
  id: string;
  name: string;
  channels: DiscordChannel[];
  roles: DiscordRole[];
}

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** Normalise GET /organization/integrations/discord/servers. */
export function toDiscordServers(raw: unknown): DiscordServer[] {
  const list =
    isJsonObject(raw) && Array.isArray(raw.servers) ? raw.servers : [];
  return list.filter(isJsonObject).map((s) => ({
    id: str(s.id),
    name: str(s.name) || str(s.id),
    channels: (Array.isArray(s.channels) ? s.channels : [])
      .filter(isJsonObject)
      .map((c) => ({
        id: str(c.id),
        name: str(c.name),
        announcement: c.announcement === true,
      }))
      .filter((c) => c.id),
    roles: (Array.isArray(s.roles) ? s.roles : [])
      .filter(isJsonObject)
      .map((r) => ({
        id: str(r.id),
        name: str(r.name),
        mentionable: r.mentionable === true,
      }))
      .filter((r) => r.id),
  }));
}
