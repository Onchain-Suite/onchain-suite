import type { AxiosError } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import { slackService } from "./slack.service";

const requestSpy = vi.spyOn(apiClient, "request");

function axiosError(status: number, body: unknown): AxiosError<unknown> {
  return {
    isAxiosError: true,
    message: "Request failed",
    name: "AxiosError",
    response: { data: body, status },
  } as unknown as AxiosError<unknown>;
}

afterEach(() => requestSpy.mockReset());

describe("slackService", () => {
  it("reads the rules with the org header and unwraps the envelope", async () => {
    requestSpy.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          team: "Acme",
          rules: [{ topic: "campaign.sent", channelId: "C1", enabled: true }],
        },
      },
    });
    const alerts = await slackService.alerts(undefined, "org_1");
    expect(alerts.team).toBe("Acme");
    expect(alerts.rules.find((r) => r.topic === "campaign.sent")).toEqual({
      topic: "campaign.sent",
      channelId: "C1",
      enabled: true,
      error: null,
    });
    const config = requestSpy.mock.calls[0]?.[0];
    expect(config?.url).toBe("/organization/integrations/slack/alerts");
    expect(config?.headers).toMatchObject({ "x-org-id": "org_1" });
  });

  it("saves every rule in one PUT, without the read-only error", async () => {
    requestSpy.mockResolvedValueOnce({
      data: { success: true, data: { team: null, rules: [] } },
    });
    const rules = [
      {
        topic: "import.completed" as const,
        channelId: "C9",
        enabled: true,
        error: null,
      },
    ];
    await slackService.saveAlerts(rules, "org_1");
    expect(requestSpy.mock.calls[0]?.[0]).toMatchObject({
      method: "PUT",
      url: "/organization/integrations/slack/alerts",
    });
    // The read-only error is not sent back.
    expect(requestSpy.mock.calls[0]?.[0]?.data).toEqual({
      rules: [{ topic: "import.completed", channelId: "C9", enabled: true }],
    });
  });

  it("turns a missing route into NOT_DEPLOYED", async () => {
    requestSpy.mockRejectedValueOnce(
      axiosError(404, {
        message: "Cannot GET /organization/integrations/slack/channels",
      })
    );
    await expect(
      slackService.channels(undefined, "org_1")
    ).rejects.toMatchObject({ code: "NOT_DEPLOYED" });
  });
});
