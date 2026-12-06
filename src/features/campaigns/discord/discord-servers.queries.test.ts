import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  discordServersKeys,
  discordServersQueries,
} from "./discord-servers.queries";

const req = vi.hoisted(() => vi.fn());
vi.mock("../dm-send/dm-send.service", () => ({ request: req }));

beforeEach(() => vi.resetAllMocks());

describe("discord servers query", () => {
  it("key matches the old literal and the options carry it", () => {
    expect(discordServersKeys.list()).toEqual(["discord", "servers"]);
    expect(discordServersQueries.list().queryKey).toEqual(
      discordServersKeys.list()
    );
  });

  it("keeps retry off and 60s stale", () => {
    const o = discordServersQueries.list();
    expect(o.retry).toBe(false);
    expect(o.staleTime).toBe(60_000);
  });

  it("queryFn hits the servers endpoint and normalises the payload", async () => {
    req.mockResolvedValueOnce({
      servers: [{ id: "s1", channels: [{ id: "c1", name: "gen" }, {}] }],
    });
    const fn = discordServersQueries.list().queryFn as () => Promise<unknown>;
    await expect(fn()).resolves.toEqual([
      {
        id: "s1",
        name: "s1",
        channels: [{ id: "c1", name: "gen", announcement: false }],
        roles: [],
      },
    ]);
    expect(req).toHaveBeenCalledWith({
      method: "GET",
      url: "/organization/integrations/discord/servers",
    });
  });

  it("queryFn propagates a rejection", async () => {
    req.mockRejectedValueOnce(new Error("403"));
    const fn = discordServersQueries.list().queryFn as () => Promise<unknown>;
    await expect(fn()).rejects.toThrow("403");
  });
});
