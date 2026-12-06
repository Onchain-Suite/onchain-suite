import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import { smartSendingKeys, smartSendingQueries } from "./smart-sending.queries";

const { service } = vi.hoisted(() => ({ service: { getSettings: vi.fn() } }));
vi.mock("./smart-sending.service", () => ({ smartSendingService: service }));

describe("smart sending queries", () => {
  it("keeps the old key shape and matches the options key", () => {
    expect(smartSendingKeys.settings()).toEqual([
      "organization",
      "settings",
      "smart-sending",
    ]);
    expect(smartSendingQueries.settings().queryKey).toEqual(
      smartSendingKeys.settings()
    );
  });

  it("calls the service, and propagates a rejection", async () => {
    service.getSettings.mockResolvedValueOnce({ windowHours: 24 });
    expect(
      await new QueryClient().fetchQuery(smartSendingQueries.settings())
    ).toEqual({ windowHours: 24 });
    service.getSettings.mockRejectedValueOnce(new Error("down"));
    await expect(
      new QueryClient().fetchQuery(smartSendingQueries.settings())
    ).rejects.toThrow("down");
  });
});
