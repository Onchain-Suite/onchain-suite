import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PushSourcePanel } from "./push-source-panel";
import { PUSH_INGEST } from "@/integrations/data/push-sources";
import { pushSourcesService } from "@/integrations/push-sources.service";

vi.mock("@/integrations/push-sources.service", () => ({
  pushSourcesService: { status: vi.fn() },
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));

const svc = vi.mocked(pushSourcesService);

function renderPanel(sourceId: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <PushSourcePanel ingest={PUSH_INGEST[sourceId]} sourceId={sourceId} />
    </QueryClientProvider>
  );
}

describe("PushSourcePanel", () => {
  beforeEach(() => vi.resetAllMocks());

  it("shows a copyable example body and what it needs for the generic sources", async () => {
    svc.status.mockResolvedValue([]);
    renderPanel("webhook-in");
    expect(screen.getByText(/"event": "deposit_made"/)).toBeTruthy();
    expect(screen.getByLabelText("Copy example body")).toBeTruthy();
    expect(
      screen.getByText(/at least one of wallet, email or userId/)
    ).toBeTruthy();
    expect(await screen.findByText("No events received yet")).toBeTruthy();
  });

  it("keeps the tool's own format for Segment", () => {
    svc.status.mockResolvedValue([]);
    renderPanel("segment");
    expect(screen.queryByText("Example body")).toBeNull();
    expect(screen.getByText(/read as-is/)).toBeTruthy();
  });

  it("shows the last live and test requests", async () => {
    svc.status.mockResolvedValue([
      {
        source: "webhook",
        lastDeliveryAt: new Date().toISOString(),
        deliveryCount: 3,
        lastReceived: 2,
        lastAccepted: 2,
        lastSkipped: 0,
        lastTestAt: new Date().toISOString(),
        lastTestReceived: 1,
        lastTestAccepted: 1,
        lastTestSkipped: 0,
      },
    ]);
    renderPanel("webhook-in");
    expect(
      await screen.findByText(
        "Last request just now: 2 received, 2 accepted, 0 skipped. 3 requests in total."
      )
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Test request just now: 1 received, 1 accepted (test key, nothing stored)."
      )
    ).toBeTruthy();
  });

  it("shows nothing new when the server has no status route", async () => {
    svc.status.mockResolvedValue(null);
    renderPanel("zapier");
    await vi.waitFor(() => expect(svc.status).toHaveBeenCalled());
    await Promise.resolve();
    expect(screen.queryByText("No events received yet")).toBeNull();
  });

  it("shows nothing new when the read fails", async () => {
    svc.status.mockRejectedValue(new Error("boom"));
    renderPanel("zapier");
    await vi.waitFor(() => expect(svc.status).toHaveBeenCalled());
    expect(screen.queryByText("No events received yet")).toBeNull();
  });
});
