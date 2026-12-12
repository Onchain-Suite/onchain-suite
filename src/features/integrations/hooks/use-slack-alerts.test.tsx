import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { appsKeys } from "../apps.queries";
import type { SlackAlerts } from "../contracts";
import { slackService } from "../slack.service";
import { completeRules } from "../utils/slack-alerts";
import { useSlackAlerts } from "./use-slack-alerts";

vi.mock("../slack.service", () => ({
  slackService: {
    alerts: vi.fn(),
    channels: vi.fn(),
    saveAlerts: vi.fn(),
    test: vi.fn(),
  },
}));

const svc = vi.mocked(slackService);
const START: SlackAlerts = { team: "Acme", rules: completeRules([]) };

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(() => useSlackAlerts("org_1", true), { wrapper });
  const cached = () =>
    client.getQueryData<SlackAlerts>(appsKeys.slackAlerts("org_1"));
  return { hook, cached };
}

const rule = (a: SlackAlerts | undefined, topic: string) =>
  a?.rules.find((r) => r.topic === topic);

describe("useSlackAlerts", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    svc.alerts.mockResolvedValue(START);
    svc.channels.mockResolvedValue([
      { id: "C1", name: "growth", isPrivate: false },
    ]);
  });

  it("shows a channel change at once, then keeps the server's answer", async () => {
    let resolve: (v: SlackAlerts) => void = () => {};
    svc.saveAlerts.mockReturnValue(
      new Promise((r) => {
        resolve = r;
      })
    );
    const { hook, cached } = setup();
    await waitFor(() => expect(hook.result.current.alerts.data).toBeTruthy());

    act(() =>
      hook.result.current.setRule({
        topic: "campaign.sent",
        patch: { channelId: "C1" },
      })
    );

    // Optimistic: on screen before the save answers, and switched on.
    await waitFor(() =>
      expect(rule(cached(), "campaign.sent")).toEqual({
        topic: "campaign.sent",
        channelId: "C1",
        enabled: true,
        error: null,
      })
    );
    expect(svc.saveAlerts).toHaveBeenCalledWith(
      expect.arrayContaining([
        { topic: "campaign.sent", channelId: "C1", enabled: true, error: null },
      ]),
      "org_1"
    );

    const saved = {
      team: "Acme",
      rules: completeRules([
        { topic: "campaign.sent", channelId: "C1", enabled: true, error: null },
      ]),
    };
    await act(async () => resolve(saved));
    await waitFor(() => expect(cached()).toEqual(saved));
  });

  it("puts a toggle back when the save fails, and reports it", async () => {
    svc.alerts.mockResolvedValue({
      team: "Acme",
      rules: completeRules([
        {
          topic: "import.completed",
          channelId: "C1",
          enabled: true,
          error: null,
        },
      ]),
    });
    svc.saveAlerts.mockRejectedValue(new Error("boom"));
    const onError = vi.fn();
    const { hook, cached } = setup();
    await waitFor(() => expect(hook.result.current.alerts.data).toBeTruthy());

    act(() =>
      hook.result.current.setRule(
        { topic: "import.completed", patch: { enabled: false } },
        onError
      )
    );

    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(rule(cached(), "import.completed")?.enabled).toBe(true);
  });
});
