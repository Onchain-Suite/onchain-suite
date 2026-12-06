import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  messagingSettingsKeys,
  messagingSettingsQueries,
} from "./messaging-settings.queries";

const { service } = vi.hoisted(() => ({
  service: { getAi: vi.fn(), getFrequencyCap: vi.fn() },
}));
vi.mock("./messaging-settings.service", () => ({
  messagingSettingsService: service,
}));

beforeEach(() => {
  service.getAi.mockReset();
  service.getFrequencyCap.mockReset();
});

describe("messaging settings queries", () => {
  it("keeps the old key shapes", () => {
    expect(messagingSettingsKeys.ai()).toEqual([
      "organization",
      "settings",
      "ai",
    ]);
    expect(messagingSettingsKeys.frequencyCap()).toEqual([
      "organization",
      "settings",
      "frequency-cap",
    ]);
    expect(messagingSettingsQueries.ai().queryKey).toEqual(
      messagingSettingsKeys.ai()
    );
    expect(messagingSettingsQueries.frequencyCap().queryKey).toEqual(
      messagingSettingsKeys.frequencyCap()
    );
  });

  it("queryFns call the service and propagate rejections", async () => {
    service.getAi.mockResolvedValue({ enabled: true });
    expect(
      await new QueryClient().fetchQuery(messagingSettingsQueries.ai())
    ).toEqual({ enabled: true });
    service.getFrequencyCap.mockRejectedValue(new Error("nope"));
    await expect(
      new QueryClient().fetchQuery(messagingSettingsQueries.frequencyCap())
    ).rejects.toThrow("nope");
  });

  it("a write through setQueryData lands on the entry the reader uses", () => {
    const qc = new QueryClient();
    qc.setQueryData(messagingSettingsKeys.ai(), {
      enabled: false,
      who: "owners",
    });
    expect(qc.getQueryData(messagingSettingsQueries.ai().queryKey)).toEqual({
      enabled: false,
      who: "owners",
    });
  });
});
