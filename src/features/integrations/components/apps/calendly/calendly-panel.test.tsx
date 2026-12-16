import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CalendlyPanel } from "./calendly-panel";
import { calendlyService } from "@/integrations/calendly.service";
import type {
  CalendlyLiveState,
  CalendlyStatus,
  CalendlyWebhookState,
} from "@/integrations/contracts";
import type * as OauthServiceModule from "@/integrations/oauth.service";

vi.mock("@/integrations/calendly.service", () => ({
  calendlyService: {
    status: vi.fn(),
    retryWebhook: vi.fn(),
    routing: vi.fn(),
    saveDefault: vi.fn(),
    saveEventType: vi.fn(),
    disconnect: vi.fn(),
  },
}));
vi.mock("@/integrations/oauth.service", async (importOriginal) => {
  const actual = await importOriginal<typeof OauthServiceModule>();
  return {
    oauthService: { ...actual.oauthService, status: vi.fn(async () => null) },
  };
});
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: "OWNER", loading: false }),
}));
vi.mock("@/audience", () => ({
  audienceQueries: {
    segments: () => ({
      queryKey: ["audience", "segments"],
      queryFn: async () => [{ id: "l1", name: "Bookers" }],
    }),
  },
}));

const svc = vi.mocked(calendlyService);

const status = (
  state: CalendlyWebhookState = "active",
  over: Partial<CalendlyStatus> = {},
  live: CalendlyLiveState | null = state === "active" ? "active" : null
): CalendlyStatus => ({
  configured: true,
  connected: true,
  account: { name: "Ada Lovelace", userUri: null },
  reconnectRequired: false,
  webhook: { state, errorCode: null, error: null, since: null, live },
  bookings: 12,
  lastBookingAt: null,
  ...over,
});

function renderPanel() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <CalendlyPanel />
    </QueryClientProvider>
  );
}

describe("CalendlyPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    svc.routing.mockResolvedValue({
      default: { listId: null, tags: ["Calendly"] },
      eventTypes: [
        {
          eventTypeId: "ABCDEF-1234",
          name: "Intro call",
          active: true,
          bookings: 5,
          lastBookingAt: null,
          listId: null,
          tags: ["Demo"],
        },
      ],
      eventTypesLive: true,
    });
  });

  it("hands off to Calendly when not connected", async () => {
    svc.status.mockResolvedValue(
      status("missing", { connected: false, account: null })
    );
    renderPanel();
    const link = await screen.findByRole("link", {
      name: /Continue with Calendly/,
    });
    expect(link.getAttribute("href")).toContain("/oauth/calendly/authorize");
  });

  it("shows bookings, consent and routing when active", async () => {
    svc.status.mockResolvedValue(status());
    renderPanel();
    expect(await screen.findByText("Receiving bookings")).toBeVisible();
    expect(screen.getByText("12 bookings")).toBeVisible();
    expect(
      screen.getByText(/not opted in to marketing until they confirm/)
    ).toBeVisible();
    expect(screen.getByText(/never removes the contact/)).toBeVisible();
    expect(await screen.findByText("Every booking")).toBeVisible();
    expect(screen.getByText("Intro call")).toBeVisible();
    expect(screen.getByText(/added to the default/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("explains a paid plan is needed and tries again", async () => {
    svc.status.mockResolvedValue(status("plan_required"));
    svc.retryWebhook.mockResolvedValue(status());
    renderPanel();
    expect(
      await screen.findByText(
        /only sends bookings to other apps on its paid plans/
      )
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(svc.retryWebhook).toHaveBeenCalledWith("org_1"));
    expect(await screen.findByText("Receiving bookings")).toBeVisible();
  });

  it("says an unchecked webhook honestly, never as active", async () => {
    svc.status.mockResolvedValue(status("active", {}, "unknown"));
    renderPanel();
    expect(await screen.findByText("Couldn't check just now")).toBeVisible();
    expect(screen.queryByText("Receiving bookings")).toBeNull();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it.each(["disabled", "gone"] as const)(
    "offers Try again when Calendly reports the webhook %s",
    async (live) => {
      svc.status.mockResolvedValue(status("active", {}, live));
      svc.retryWebhook.mockResolvedValue(status());
      renderPanel();
      fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
      await waitFor(() =>
        expect(svc.retryWebhook).toHaveBeenCalledWith("org_1")
      );
      expect(await screen.findByText("Receiving bookings")).toBeVisible();
    }
  );

  it("asks for a reconnect and holds Try again until then", async () => {
    svc.status.mockResolvedValue(status("error", { reconnectRequired: true }));
    renderPanel();
    expect(await screen.findByText("Reconnect Calendly")).toBeVisible();
    expect(
      await screen.findByRole("link", { name: /Reconnect with Calendly/ })
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("saves the default tags on blur", async () => {
    svc.status.mockResolvedValue(status());
    svc.saveDefault.mockResolvedValue({ listId: "l1", tags: ["Calendly"] });
    renderPanel();
    const tags = await screen.findByRole("textbox", {
      name: "Tags for Every booking",
    });
    fireEvent.change(tags, { target: { value: "Calendly, vip" } });
    fireEvent.blur(tags);
    await waitFor(() =>
      expect(svc.saveDefault).toHaveBeenCalledWith(
        { listId: null, tags: ["Calendly", "vip"] },
        "org_1"
      )
    );
  });
});
