import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { WebhooksPanel } from "./webhooks-panel";
import type {
  WebhookDelivery,
  WebhookEndpoint,
} from "@/integrations/contracts";
import { DeveloperApiError } from "@/integrations/developer.service";

const state = vi.hoisted(() => ({
  query: {} as Record<string, unknown>,
  stats: {} as Record<string, unknown>,
  deliveries: [] as unknown[],
  toggling: false,
  setStatus: vi.fn(),
  test: vi.fn(),
  remove: vi.fn(),
  replay: vi.fn(),
}));

vi.mock("@/integrations/hooks/use-webhooks", () => ({
  useWebhooks: () => state.query,
  useWebhookTopics: () => ({
    data: ["contact.created", "email.bounced"],
    isPending: false,
  }),
  useWebhookActions: () => ({
    test: { mutate: state.test, isPending: false },
    setStatus: { mutate: state.setStatus, isPending: state.toggling },
    remove: { mutate: state.remove, isPending: false },
  }),
}));

vi.mock("@/integrations/hooks/use-webhook-deliveries", () => ({
  useWebhookStats: () => state.stats,
  useWebhookDeliveries: () => ({
    data: { deliveries: state.deliveries, retentionDays: 14 },
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
  useReplayDelivery: () => ({ mutate: state.replay, isPending: false }),
  useRollWebhookSecret: () => ({
    mutate: vi.fn(),
    reset: vi.fn(),
    isPending: false,
  }),
}));

// The form brings React Query and the session with it; the panel's own
// behaviour is what is under test here.
vi.mock("./endpoint-dialog", () => ({ EndpointDialog: () => null }));

const hook = (over: Partial<WebhookEndpoint>): WebhookEndpoint => ({
  id: "wh_1",
  url: "https://api.one.xyz/hooks",
  events: ["contact.created"],
  status: "active",
  secretHint: "whsec_••••1111",
  lastDeliveryAt: "2026-11-10T10:00:00Z",
  lastDeliveryStatus: 200,
  failureCount: 0,
  createdAt: "2026-10-01T10:00:00Z",
  ...over,
});

const delivery = (over: Partial<WebhookDelivery>): WebhookDelivery => ({
  id: "att_1",
  deliveryId: "d_1",
  event: "contact.created",
  trigger: "event",
  attempt: 1,
  ok: true,
  statusCode: 200,
  durationMs: 120,
  error: null,
  request: '{"id":"d_1","type":"contact.created"}',
  response: "ok",
  createdAt: "2026-12-09T10:00:00Z",
  ...over,
});

const loaded = (data: WebhookEndpoint[]) => ({
  data,
  isPending: false,
  isError: false,
  isSuccess: true,
  error: null,
  refetch: vi.fn(),
});

const openEndpoint = (host: RegExp) => {
  fireEvent.click(screen.getByRole("button", { name: host }));
  return within(screen.getByRole("region", { name: "Endpoint" }));
};

describe("WebhooksPanel", () => {
  beforeEach(() => {
    state.setStatus.mockReset();
    state.test.mockReset();
    state.remove.mockReset();
    state.replay.mockReset();
    state.toggling = false;
    state.deliveries = [];
    state.stats = { data: undefined, isSuccess: false, isError: false };
  });

  it("lays every endpoint on the board and opens the one picked", () => {
    state.query = loaded([
      hook({}),
      hook({ id: "wh_2", url: "https://api.two.xyz/hooks", status: "paused" }),
    ]);
    render(<WebhooksPanel />);

    const board = within(
      screen.getByRole("region", { name: "Webhooks board" })
    );
    expect(board.getByText("api.one.xyz")).toBeInTheDocument();
    expect(board.getByText("api.two.xyz")).toBeInTheDocument();

    const detail = openEndpoint(/api\.two\.xyz/);
    expect(detail.getByText("https://api.two.xyz/hooks")).toBeInTheDocument();
    // A paused endpoint cannot be sent a test, from the header or the
    // empty delivery log.
    const tests = detail.getAllByRole("button", { name: "Send test" });
    expect(tests.length).toBeGreaterThan(0);
    for (const b of tests) expect(b).toBeDisabled();
  });

  it("shows the day's delivered share, and unknown when nothing was measured", () => {
    state.query = loaded([
      hook({}),
      hook({ id: "wh_2", url: "https://api.two.xyz/x" }),
    ]);
    state.stats = {
      data: {
        windowHours: 24,
        endpoints: [
          {
            endpointId: "wh_1",
            attempts: 10,
            succeeded: 9,
            failed: 1,
            successRate: 0.9,
            avgDurationMs: 180,
            lastAttemptAt: "2026-12-09T10:00:00Z",
          },
        ],
      },
      isSuccess: true,
      isError: false,
    };
    render(<WebhooksPanel />);

    const one = screen.getByRole("button", { name: /api\.one\.xyz/ });
    expect(within(one).getAllByText("90%").length).toBeGreaterThan(0);
    expect(within(one).getByText("180 ms")).toBeInTheDocument();
    // Measured, nothing attempted: 0 attempts, rate unknown (never 0%).
    const two = screen.getByRole("button", { name: /api\.two\.xyz/ });
    expect(within(two).getByText("0")).toBeInTheDocument();
    expect(within(two).queryByText("0%")).toBeNull();
  });

  it("pauses and resumes from the switch", () => {
    state.query = loaded([hook({})]);
    render(<WebhooksPanel />);
    const detail = openEndpoint(/api\.one\.xyz/);

    fireEvent.click(detail.getByRole("switch", { name: "Active" }));
    expect(state.setStatus).toHaveBeenCalledWith({
      id: "wh_1",
      status: "paused",
    });
  });

  // Two saves in flight can land out of order.
  it("holds the switch while a pause or resume is being saved", () => {
    state.query = loaded([hook({})]);
    state.toggling = true;
    render(<WebhooksPanel />);
    const detail = openEndpoint(/api\.one\.xyz/);

    expect(detail.getByRole("switch", { name: "Active" })).toBeDisabled();
  });

  it("offers to resume an endpoint the backend marked failing", () => {
    state.query = loaded([hook({ status: "failing", failureCount: 8 })]);
    render(<WebhooksPanel />);

    expect(screen.getAllByText("Failing, 8 in a row").length).toBeGreaterThan(
      0
    );
    const detail = openEndpoint(/api\.one\.xyz/);
    fireEvent.click(detail.getByRole("button", { name: "Resume deliveries" }));
    expect(state.setStatus).toHaveBeenCalledWith({
      id: "wh_1",
      status: "active",
    });
  });

  it("asks before removing, and only removes on confirm", () => {
    state.query = loaded([hook({})]);
    render(<WebhooksPanel />);
    const detail = openEndpoint(/api\.one\.xyz/);

    fireEvent.click(detail.getByRole("button", { name: "Remove endpoint" }));
    expect(state.remove).not.toHaveBeenCalled();

    const dialog = within(
      screen.getByRole("dialog", { name: "Remove this endpoint?" })
    );
    fireEvent.click(dialog.getByRole("button", { name: "Remove endpoint" }));
    expect(state.remove).toHaveBeenCalledWith("wh_1", expect.anything());
  });

  it("lists deliveries and replays the one picked", () => {
    state.query = loaded([hook({})]);
    state.deliveries = [
      delivery({}),
      delivery({
        id: "att_2",
        ok: false,
        statusCode: 500,
        attempt: 2,
        error: "Your endpoint answered 500. Expected a 2xx.",
      }),
    ];
    render(<WebhooksPanel />);
    const detail = openEndpoint(/api\.one\.xyz/);

    const list = within(detail.getByRole("list", { name: "Deliveries" }));
    fireEvent.click(list.getByText(/attempt 2/));
    expect(
      detail.getByText("Your endpoint answered 500. Expected a 2xx.")
    ).toBeInTheDocument();
    fireEvent.click(detail.getByRole("button", { name: "Replay" }));
    expect(state.replay).toHaveBeenCalledWith("att_2");
  });

  it("will not replay a delivery whose body was not kept", () => {
    state.query = loaded([hook({})]);
    state.deliveries = [delivery({ request: null })];
    render(<WebhooksPanel />);
    const detail = openEndpoint(/api\.one\.xyz/);

    expect(detail.getByRole("button", { name: "Replay" })).toBeDisabled();
  });

  it("says what to do when there are no endpoints", () => {
    state.query = loaded([]);
    render(<WebhooksPanel />);

    expect(screen.getByText("No endpoints yet")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Add endpoint/ }).length).toBe(
      2
    );
  });

  it("tells a member who cannot manage webhooks why, with nothing to retry", () => {
    state.query = {
      data: undefined,
      isPending: false,
      isError: true,
      isSuccess: false,
      error: new DeveloperApiError("Forbidden", { status: 403 }),
      refetch: vi.fn(),
    };
    render(<WebhooksPanel />);

    expect(
      screen.getByText("Only workspace owners and admins can manage webhooks.")
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
    expect(screen.getByRole("button", { name: /Add endpoint/ })).toBeDisabled();
  });
});
