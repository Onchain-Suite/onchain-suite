import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { developerKeys, developerQueries } from "./developer.queries";

const svc = vi.hoisted(() => ({
  listKeys: vi.fn(),
  listWebhooks: vi.fn(),
  listWebhookEvents: vi.fn(),
}));
vi.mock("./developer.service", () => ({ developerService: svc }));

const client = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

beforeEach(() => vi.resetAllMocks());

describe("developerKeys", () => {
  it("keeps the exact shapes the inline literals had", () => {
    expect(developerKeys.keys("o")).toEqual(["developer", "keys", "o"]);
    expect(developerKeys.webhooks("o")).toEqual(["developer", "webhooks", "o"]);
    expect(developerKeys.topics("o")).toEqual([
      "developer",
      "webhook-events",
      "o",
    ]);
    expect(developerKeys.keys(null)).toEqual(["developer", "keys", null]);
  });

  it("keeps one workspace's keys apart from another's", () => {
    expect(developerKeys.keys("a")).not.toEqual(developerKeys.keys("b"));
    expect(developerKeys.webhooks("a")).not.toEqual(
      developerKeys.webhooks("b")
    );
  });

  it("invalidation prefixes are prefixes of the keys they refresh", () => {
    expect(developerKeys.keys("o").slice(0, 2)).toEqual(
      developerKeys.keysAll()
    );
    expect(developerKeys.webhooks("o").slice(0, 2)).toEqual(
      developerKeys.webhooksAll()
    );
    expect(developerKeys.topics("o")[0]).toBe(developerKeys.all[0]);
  });
});

describe("developerQueries", () => {
  it("queryKey equals the factory key", () => {
    expect(developerQueries.keys("o").queryKey).toEqual(
      developerKeys.keys("o")
    );
    expect(developerQueries.webhooks("o").queryKey).toEqual(
      developerKeys.webhooks("o")
    );
    expect(developerQueries.topics("o").queryKey).toEqual(
      developerKeys.topics("o")
    );
  });

  it("topics stay fresh for 30 minutes", () => {
    expect(developerQueries.topics("o").staleTime).toBe(30 * 60 * 1000);
  });

  it("fetches through the service with the org id", async () => {
    svc.listKeys.mockResolvedValue([{ id: "k" }]);
    await expect(
      client().fetchQuery(developerQueries.keys("o"))
    ).resolves.toEqual([{ id: "k" }]);
    expect(svc.listKeys).toHaveBeenCalledWith("o");
  });

  it("passes undefined, not null, when there is no org", async () => {
    svc.listWebhooks.mockResolvedValue([]);
    await client().fetchQuery(developerQueries.webhooks(null));
    expect(svc.listWebhooks).toHaveBeenCalledWith(undefined);
  });

  it("propagates a service rejection", async () => {
    svc.listWebhookEvents.mockRejectedValue(new Error("boom"));
    await expect(
      client().fetchQuery(developerQueries.topics("o"))
    ).rejects.toThrow("boom");
  });
});
