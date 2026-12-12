import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LeadAdsPanel } from "./lead-ads-panel";
import type { LeadAdsEndpoint } from "@/integrations/contracts";
import { appRecipeFor } from "@/integrations/data/recipes/app-recipes";
import { googleLeadAdsService } from "@/integrations/google-lead-ads.service";
import type { AppRecipe } from "@/integrations/types/app-recipe";
import { ConnectionsError } from "@/integrations/utils/connection-errors";

vi.mock("@/integrations/google-lead-ads.service", () => ({
  googleLeadAdsService: {
    endpoint: vi.fn(),
    create: vi.fn(),
    rotate: vi.fn(),
    remove: vi.fn(),
    forms: vi.fn(),
    saveForm: vi.fn(),
  },
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: "ADMIN", loading: false }),
}));
vi.mock("@/audience", () => ({
  audienceQueries: {
    segments: () => ({
      queryKey: ["audience", "segments"],
      queryFn: async () => [{ id: "l1", name: "Google leads" }],
    }),
  },
}));

const svc = vi.mocked(googleLeadAdsService);
const recipe = appRecipeFor("google-lead-ads") as AppRecipe;

const endpoint = (over: Partial<LeadAdsEndpoint> = {}): LeadAdsEndpoint => ({
  url: "https://api.example/hooks/google-lead-ads/tok",
  key: "k_live_abcdef123456",
  createdAt: "2026-12-12T10:00:00Z",
  lastDeliveryAt: null,
  deliveries: 0,
  lastTestAt: null,
  ...over,
});

function renderPanel() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <LeadAdsPanel recipe={recipe} />
    </QueryClientProvider>
  );
}

describe("LeadAdsPanel", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    svc.forms.mockResolvedValue([]);
  });
  afterEach(() => vi.useRealTimers());

  it("is quietly not available on a server without the route", async () => {
    svc.endpoint.mockRejectedValue(
      new ConnectionsError("missing", "NOT_DEPLOYED", 404)
    );
    renderPanel();
    expect(await screen.findByText(/Not available yet/)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("button", { name: /Create/ })).toBeNull();
  });

  it("creates the URL only on a click", async () => {
    svc.endpoint.mockResolvedValue(null);
    svc.create.mockResolvedValue(endpoint());
    renderPanel();
    fireEvent.click(
      await screen.findByRole("button", { name: "Create webhook URL" })
    );
    expect(await screen.findByText(endpoint().url)).toBeInTheDocument();
    expect(svc.create).toHaveBeenCalledTimes(1);
  });

  it("masks the key until revealed", async () => {
    svc.endpoint.mockResolvedValue(endpoint());
    renderPanel();
    expect(await screen.findByText("••••••••••••3456")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reveal" }));
    expect(screen.getByText("k_live_abcdef123456")).toBeInTheDocument();
  });

  it("waits for test data, polling every 5s, then confirms and stops", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    svc.endpoint
      .mockResolvedValueOnce(endpoint())
      .mockResolvedValueOnce(endpoint())
      .mockResolvedValue(endpoint({ lastTestAt: new Date().toISOString() }));
    renderPanel();

    expect(
      await screen.findByText(/Waiting for test data/)
    ).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000);
    });
    expect(await screen.findByText(/Test lead received/)).toBeInTheDocument();

    const calls = svc.endpoint.mock.calls.length;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20_000);
    });
    expect(svc.endpoint.mock.calls.length).toBe(calls);
  });

  it("gives up after two minutes and offers Check again", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    svc.endpoint.mockResolvedValue(endpoint());
    renderPanel();

    expect(
      await screen.findByText(/Waiting for test data/)
    ).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(121_000);
    });
    expect(await screen.findByText(/No test data yet/)).toBeInTheDocument();
    const calls = svc.endpoint.mock.calls.length;
    expect(calls).toBeLessThanOrEqual(26);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(svc.endpoint.mock.calls.length).toBe(calls);

    fireEvent.click(screen.getByRole("button", { name: "Check again" }));
    await waitFor(() =>
      expect(svc.endpoint.mock.calls.length).toBeGreaterThan(calls)
    );
    expect(
      await screen.findByText(/Waiting for test data/)
    ).toBeInTheDocument();
  });

  it("warns that the old URL stops working before rotating", async () => {
    svc.endpoint.mockResolvedValue(endpoint({ deliveries: 2 }));
    svc.rotate.mockResolvedValue(endpoint({ url: "https://api.example/new" }));
    renderPanel();
    fireEvent.click(
      await screen.findByRole("button", { name: "Rotate URL and key" })
    );
    expect(
      screen.getByText(/old URL stops working straight away/)
    ).toBeInTheDocument();
    expect(svc.rotate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Rotate" }));
    expect(
      await screen.findByText("https://api.example/new")
    ).toBeInTheDocument();
  });
});
